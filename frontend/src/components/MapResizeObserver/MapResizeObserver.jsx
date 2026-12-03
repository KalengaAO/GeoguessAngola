import { useEffect } from "react";
import { useMap } from "react-leaflet";

function MapResizeObserver() {
    const map = useMap();

    useEffect(() => {
        const container = map.getContainer();
        let animationFrame;
        const observer = new ResizeObserver(() => {
            cancelAnimationFrame(animationFrame);
            animationFrame = requestAnimationFrame(() => {
                map.invalidateSize({ pan: false });
            });
        });

        observer.observe(container);
        return () => {
            observer.disconnect();
            cancelAnimationFrame(animationFrame);
        };
    }, [map]);

    return null;
}

export default MapResizeObserver;
