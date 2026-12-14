//start maintenance availability synchronisation and return a function that stops future runs
function startReconciler(service, onError = console.error) {
    let stopped = false;
    let timer;

    //synchronise availability and report failures through the supplied error handler
    async function run() {
        try {
            await service.reconcileAllRecords();
        } 
        catch (error) {
            onError('Maintenance availability synchronisation failed:', error);
        } 
        finally {
            if(!stopped) {
                //schedule the next run 60 seconds after this attempt finishes to prevent overlapping runs
                timer = setTimeout(run, 60000);
                //allow the Node.js process to exit even while the next run is scheduled
                timer.unref();
            }
        }
    }

    //run the first synchronisation immediately
    void run();

    //stop future scheduling and clear any pending timer
    return () => {
        stopped = true;
        clearTimeout(timer);
    };
}

module.exports = startReconciler;