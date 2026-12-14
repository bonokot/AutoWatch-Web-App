import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { uploadVehicleImage, deleteVehicleImage } from '../services/vehicleImageApi';
import VehicleImage from './vehicleImage';
import '../styles/vehicleImages.css';

export default function VehicleImageManager() {
    const [vehicles, setVehicles] = useState([]);
    const [vehicleId, setVehicleId] = useState('');
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState('');
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [revision, setRevision] = useState(0);
    const [reload, setReload] = useState(0);
    const [inputKey, setInputKey] = useState(0);

    //load the registered vehicles available for photo management
    useEffect(() => {
        let active = true;
        setLoading(true);
        api.get('/vehicles').then((result) => {
            const rows = result?.data ?? result;
            if (!Array.isArray(rows)) throw new Error('Unable to load vehicles.');
            if (active) setVehicles(rows);
        }).catch((e) => { if (active) setError(e.message); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [reload]);

    //create a temporary preview for the selected file and release it when replaced
    useEffect(() => {
        if (!file) { setPreview(''); return; }
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    //clear the selected file and reset the file input
    function clearFile() { 
        setFile(null); 
        setInputKey((key) => key + 1);
    }

    //upload the selected photo and refresh the saved image after success
    async function savePhoto() {
        if (busy) return;
        setBusy(true); setError(''); setMessage('');

        try {
            await uploadVehicleImage(vehicleId, file);
            clearFile(); setRevision((n) => n + 1); setMessage('Vehicle photo saved.');
        } 
        catch (e) { 
            setError(e.message); 
        }
        finally { 
            setBusy(false); 
        }
    }

    //confirm photo removal and refresh the image after deletion
    async function removePhoto() {
        if (busy || !window.confirm('Remove the saved photo for this vehicle?')) return;
        setBusy(true); setError(''); setMessage('');
        try {
            await deleteVehicleImage(vehicleId);
            clearFile(); setRevision((n) => n + 1); setMessage('Vehicle photo removed.');
        } catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }

    const vehicle = vehicles.find((row) => String(row.vehicleId) === vehicleId);
    return <section className="card vehicle_image_manager" aria-labelledby="vehicle_photos_title">
        <div className="vehicle_image_heading">
            <div><h2 id="vehicle_photos_title">Vehicle photos</h2>
                <p>Select a registered vehicle to upload, replace or remove its photo.</p></div>
            <button type="button" className="aw_button aw_button_secondary" disabled={busy || loading}
                onClick={() => { setError(''); setReload((n) => n + 1); }}>Refresh vehicles</button>
        </div>
        <label className="vehicle_image_field">Vehicle
            <select value={vehicleId} disabled={busy || loading} onChange={(event) => {
                setVehicleId(event.target.value); clearFile(); setError(''); setMessage('');
            }}>
                <option value="">{loading ? 'Loading vehicles…' : 'Select a vehicle'}</option>
                {vehicles.map((row) => <option key={row.vehicleId} value={row.vehicleId}>
                    {row.registrationNumber} — {row.make} {row.model} ({row.modelYear})
                </option>)}
            </select>
        </label>
        {vehicle && <div className="vehicle_image_editor">
            {/*display the photo preview and controls for selecting, validating and saving an image*/}
            <div>
                {preview ? <div className="fleet_vehicle_visual"><img className="fleet_vehicle_photo" src={preview}
                    alt="Selected vehicle photo preview" /></div>
                    : <VehicleImage vehicleId={vehicle.vehicleId} alt={`${vehicle.make} ${vehicle.model}`} revision={revision} />}
                <p className="vehicle_image_hint">{file ? 'Preview — upload to save this photo.' : 'Current saved photo'}</p>
            </div>
            <div>
                <label className="vehicle_image_field">Choose photo
                    <input key={inputKey} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
                        onChange={(event) => {
                            const chosen = event.target.files?.[0];
                            setError(''); setMessage(''); setFile(null);
                            if (!chosen) return;
                            if (chosen.size > 2 * 1024 * 1024) { setError('The photo must be 2 MB or smaller.'); return; }
                            if (!['image/jpeg', 'image/png', 'image/webp'].includes(chosen.type)) {
                                setError('Choose a JPEG, PNG or WebP photo.'); return;
                            }
                            setFile(chosen);
                        }} />
                </label>
                <p className="vehicle_image_hint">JPEG, PNG or WebP. Maximum 2 MB per vehicle.</p>
                <div className="vehicle_image_actions">
                    <button type="button" className="aw_button" disabled={busy || !file} onClick={savePhoto}>
                        {busy ? 'Working…' : 'Upload photo'}</button>
                    <button type="button" className="aw_button aw_button_secondary" disabled={busy} onClick={removePhoto}>Remove saved photo</button>
                </div>
            </div>
        </div>}
        {error && <p className="portal_message portal_error" role="alert">{error}</p>}
        {message && <p className="portal_message portal_success" role="status">{message}</p>}
    </section>;
}