import { useOutletContext } from "react-router-dom";
import { Moon, Sun } from "lucide-react";

function AdminSettingsAppearancePage() {
    const { theme, setTheme } = useOutletContext();

    return (
        <div className="admin-page admin-settings-page">
            <section className="admin-page__intro">
                <div>
                    <p className="admin-eyebrow">DEFINIÇÕES</p>
                    <h2>Aparência</h2>
                    <p>Escolhe o tema usado no painel administrativo.</p>
                </div>
            </section>
            <section className="admin-card admin-settings-card">
                <div className="admin-card__heading">
                    <div className="admin-card__icon">
                        {theme === "dark" ? (
                            <Moon size={18} aria-hidden="true" />
                        ) : (
                            <Sun size={18} aria-hidden="true" />
                        )}
                    </div>
                    <div>
                        <h3>Tema</h3>
                        <p>A preferência fica guardada neste navegador.</p>
                    </div>
                </div>
                <div className="admin-theme-options" role="group" aria-label="Tema">
                    <button
                        type="button"
                        className={`admin-theme-option${theme === "light" ? " is-selected" : ""}`}
                        aria-pressed={theme === "light"}
                        onClick={() => setTheme("light")}
                    >
                        <Sun size={20} aria-hidden="true" />
                        Claro
                    </button>
                    <button
                        type="button"
                        className={`admin-theme-option${theme === "dark" ? " is-selected" : ""}`}
                        aria-pressed={theme === "dark"}
                        onClick={() => setTheme("dark")}
                    >
                        <Moon size={20} aria-hidden="true" />
                        Escuro
                    </button>
                </div>
            </section>
        </div>
    );
}

export default AdminSettingsAppearancePage;
