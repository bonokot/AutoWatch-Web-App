import { useEffect, useRef, useState } from 'react';
import { fetchVehicleImage } from '../services/vehicleImageApi';

export default function VehicleImage({ vehicleId, alt, revision = 0 }) {
    const containerRef = useRef(null);
    const [visible, setVisible] = useState(false);
    const [image, setImage] = useState(null);

    //delay image loading until the vehicle approaches the visible screen area
    useEffect(() => {
        if (!('IntersectionObserver' in window)) { setVisible(true); return; }
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
        }, { rootMargin: '200px' });
        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    //fetch the vehicle photo when needed and release requests and temporary URLs during cleanup
    useEffect(() => {
        setImage(null);
        if (!visible || !vehicleId) return;
        const controller = new AbortController();
        let objectUrl;
        fetchVehicleImage(vehicleId, controller.signal).then((blob) => {
            if (controller.signal.aborted) return;
            objectUrl = URL.createObjectURL(blob);
            setImage({ src: objectUrl, vehicleId, revision });
        }).catch(() => { /*missing or inaccessible photos show the fallback*/ });
        return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
    }, [vehicleId, visible, revision]);

    //display only the image matching the current vehicle and revision, otherwise show the fallback
    const src = image?.vehicleId === vehicleId && image?.revision === revision ? image.src : null;
    return <div className="fleet_vehicle_visual" ref={containerRef}>
        {src ? <img className="fleet_vehicle_photo" src={src} alt={alt} decoding="async"
            onError={() => setImage(null)} /> : <span className="fleet_photo_empty">Photo unavailable</span>}
    </div>;
}