import { Volume2, VolumeX } from "lucide-react";
import "./SoundToggle.css";

function SoundToggle({ enabled, onToggle }) {
    return (
        <button
            type="button"
            className="sound-toggle"
            onClick={onToggle}
            aria-label={
                enabled ? "Silenciar efeitos sonoros" : "Activar efeitos sonoros"
            }
            aria-pressed={enabled}
        >
            {enabled ? (
                <Volume2 size={16} aria-hidden="true" />
            ) : (
                <VolumeX size={16} aria-hidden="true" />
            )}
            <span>{enabled ? "Som ligado" : "Som desligado"}</span>
        </button>
    );
}

export default SoundToggle;
