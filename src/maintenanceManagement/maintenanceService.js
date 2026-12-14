const maintenanceRepo = require('./maintenanceRepository');

//define the supported maintenance types and workflow statuses
const maintenanceTypes = [
    'Service', 'Repair', 'Tyre Replacement', 'Brake Service',
    'Battery Replacement', 'Other',
];

const maintenanceStatuses = ['Scheduled', 'In Progress', 'Completed'];

//throw a request error carrying the HTTP status expected by the controller
function fail(message, statusCode = 400) {
    throw Object.assign(new Error(message), { statusCode });
}

//validate an identifier as a positive safe integer and return its numeric value
function positiveId(value, label) {
    if (!['number', 'string'].includes(typeof value)) {
        fail(`Select a valid ${label}.`);
    }

    const id = Number(value);
    if (!Number.isSafeInteger(id) || id <= 0) {
        fail(`Select a valid ${label}.`);
    }

    return id;
}

//require a real calendar date in YYYY-MM-DD format within the supported database range
function validDate(value, label) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        fail(`Enter a valid ${label}.`);
    }

    const date = new Date(`${value}T00:00:00Z`);

    if (value < '1000-01-01' || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value) {
        fail(`Enter a valid ${label}.`);
    }

    return value;
}

//validate a non-negative decimal value and format it with two decimal places
function decimalValue(value, label) {
    if (!['string', 'number'].includes(typeof value)) {
        fail(`Enter a valid ${label}.`);
    }

    const text = String(value).trim();

    if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(text)) {
        fail(`Enter a ${label} from 0 to 99999999.99, with up to two decimal places.`);
    }

    return Number(text).toFixed(2);
}

//return today's date in Johannesburg as a YYYY-MM-DD string
function todayKey() {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());

    const getPart = (type) => parts.find((part) => part.type === type).value;

    return `${getPart('year')}-${getPart('month')}-${getPart('day')}`;
}

//validate and normalise submitted maintenance details before database operations
function validateRecord(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        fail('Enter maintenance details.');
    }

    const vehicleId = positiveId(body.vehicleId, 'vehicle');
    const status = body.maintenanceStatus ?? 'Scheduled';

    if (!maintenanceTypes.includes(body.maintenanceType)) {
        fail('Select a valid maintenance type.');
    }

    if (!maintenanceStatuses.includes(status)) {
        fail('Select a valid maintenance status.');
    }

    const scheduledDate = validDate(body.scheduledDate, 'scheduled date');
    let completedDate = null;

    //require a completion date from the scheduled date through today for completed work only
    if (status === 'Completed') {
        completedDate = validDate(body.completedDate, 'completed date');
        if (completedDate < scheduledDate) {
            fail('The completed date cannot be before the scheduled date.');
        }

        if (completedDate > todayKey()) {
            fail('The completed date cannot be in the future.');
        }

    } 
    else if (body.completedDate !== undefined && body.completedDate !== null && body.completedDate !== '') {
        fail('Only completed maintenance can have a completed date.');
    }

    //prevent work from being marked In Progress before its scheduled date
    if (status === 'In Progress' && scheduledDate > todayKey()) {
        fail('Work cannot be in progress before its scheduled date.');
    }

    //validate the optional description and limit it to 255 characters
    if (body.description != null && typeof body.description !== 'string') {
        fail('Enter a valid description.');
    }

    const description = body.description?.trim() || null;

    if (description && [...description].length > 255) {
        fail('The description must be 255 characters or fewer.');
    }

    return {
        vehicleId: vehicleId,
        maintenanceType: body.maintenanceType,
        scheduledDate: scheduledDate,
        completedDate: completedDate,
        odometerReading: decimalValue(body.odometerReading, 'odometer reading'),
        cost: decimalValue(body.cost ?? 0, 'cost'),
        description,
        maintenanceStatus: status,
    };
}

//retrieve all maintenance records through the repository
async function getAllRecords() {
    return maintenanceRepo.getAllRecords();
}

//validate the record ID and return the record or a not-found error
async function getRecordById(maintenanceId) {
    const record = await maintenanceRepo.getRecordById(positiveId(maintenanceId, 'maintenance record'));
    
    if (!record) {
        fail('This maintenance record does not exist.', 404);
    }

    return record;
}

//synchronise affected vehicles individually using today's Johannesburg date
async function reconcileAllRecords() {
    const today = todayKey();
    const vehicleIds = await maintenanceRepo.getReconciliationIds(today);
    
    for (const vehicleId of vehicleIds) {
        await maintenanceRepo.withTransaction(async (connection) => {
            const vehicle = await maintenanceRepo.getVehicle(vehicleId, connection);
            if (vehicle) await maintenanceRepo.syncAvailability(vehicle, today, connection);
        });
    }
}

//create a validated maintenance record and synchronise vehicle availability in one transaction
async function createRecord(body) {
    const record = validateRecord(body);

    return maintenanceRepo.withTransaction(async (connection) => {
        const vehicle = await maintenanceRepo.getVehicle(record.vehicleId, connection);

        if (!vehicle) {
            fail('This vehicle does not exist.', 404);
        }

        const created = await maintenanceRepo.createRecord(record, connection);

        await maintenanceRepo.syncAvailability(vehicle, todayKey(), connection);

        return created;
    });
}

//update a validated record and synchronise vehicle availability in one transaction
async function updateRecord(maintenanceId, body) {
    const id = positiveId(maintenanceId, 'maintenance record');
    const record = validateRecord(body);

    return maintenanceRepo.withTransaction(async (connection) => {
        //lock the vehicle before the maintenance record to match the order used by other operations
        const vehicle = await maintenanceRepo.getVehicle(record.vehicleId, connection);
        const existing = await maintenanceRepo.lockRecord(id, connection);

        if (!existing) {
            fail('This maintenance record does not exist.', 404);
        }

        //protect completed records, prevent backward status changes and keep the vehicle unchanged
        if (existing.maintenanceStatus === 'Completed') {
            fail('Completed maintenance records are read-only.', 409);
        }

        if (existing.maintenanceStatus === 'In Progress' && record.maintenanceStatus === 'Scheduled') {
            fail('Work already in progress cannot be moved back to Scheduled.', 409);
        }

        if (Number(existing.vehicleId) !== record.vehicleId) {
            fail('The vehicle cannot be changed on an existing maintenance record.', 409);
        }

        if (!vehicle) {
            fail('This vehicle does not exist.', 404);
        }
        const updated = await maintenanceRepo.updateRecord(id, record, connection);

        await maintenanceRepo.syncAvailability(vehicle, todayKey(), connection);

        return updated;
    });
}

//delete scheduled maintenance and synchronise vehicle availability in one transaction
async function deleteRecord(maintenanceId) {
    const id = positiveId(maintenanceId, 'maintenance record');
    const hint = await maintenanceRepo.getRecordById(id);

    if (!hint) {
        fail('This maintenance record does not exist.', 404);
    }

    return maintenanceRepo.withTransaction(async (connection) => {
        const vehicle = await maintenanceRepo.getVehicle(hint.vehicleId, connection);
        const existing = await maintenanceRepo.lockRecord(id, connection);

        if (!existing) {
            fail('This maintenance record does not exist.', 404);
        }

        //reject concurrent vehicle changes and allow deletion only while the record is Scheduled
        if (Number(existing.vehicleId) !== Number(hint.vehicleId)) {
            fail('The record changed. Refresh and try again.', 409);
        }

        if (existing.maintenanceStatus !== 'Scheduled') {
            fail('Only scheduled maintenance records can be deleted.', 409);
        }

        await maintenanceRepo.deleteRecord(id, connection);

        if (vehicle) await maintenanceRepo.syncAvailability(vehicle, todayKey(), connection);
    });
}

module.exports = {getAllRecords, getRecordById, reconcileAllRecords, createRecord, updateRecord, deleteRecord};