import { Expand, Shrink } from "lucide-react";
import "./PanelResizeButton.css";

function PanelResizeButton({ label, expanded, onClick }) {
    return (
        <button
            type="button"
            className="panel-resize-button"
            aria-label={
                expanded
                    ? `Restaurar tamanho de ${label}`
                    : `Ampliar ${label}`
            }
            aria-pressed={expanded}
            title={expanded ? "Restaurar tamanho" : `Ampliar ${label}`}
            onClick={onClick}
        >
            {expanded ? <Shrink size={17} /> : <Expand size={17} />}
        </button>
    );
}

export default PanelResizeButton;
