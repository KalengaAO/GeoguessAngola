import { toast } from "sonner";

function AdminSettingsAccountPage() {
    function handleSubmit(event) {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        if (formData.get("new-password") !== formData.get("confirm-password")) {
            toast.error("As palavras-passe novas não coincidem.");
            return;
        }
        toast.info("A alteração da palavra-passe será ligada ao servidor mais tarde.");
        event.currentTarget.reset();
    }

    return (
        <div className="admin-page admin-settings-page">
            <section className="admin-page__intro">
                <div>
                    <p className="admin-eyebrow">DEFINIÇÕES</p>
                    <h2>Conta</h2>
                    <p>Altera a palavra-passe da conta.</p>
                </div>
            </section>
            <section className="admin-card admin-settings-card">
                <form onSubmit={handleSubmit}>
                    <label className="admin-field">
                        <span>Palavra-passe actual</span>
                        <input
                            type="password"
                            name="current-password"
                            autoComplete="current-password"
                            required
                        />
                    </label>
                    <label className="admin-field">
                        <span>Nova palavra-passe</span>
                        <input
                            type="password"
                            name="new-password"
                            autoComplete="new-password"
                            minLength={8}
                            required
                        />
                    </label>
                    <label className="admin-field">
                        <span>Confirmar nova palavra-passe</span>
                        <input
                            type="password"
                            name="confirm-password"
                            autoComplete="new-password"
                            minLength={8}
                            required
                        />
                    </label>
                    <button className="admin-button admin-button--primary">
                        Actualizar palavra-passe
                    </button>
                </form>
            </section>
        </div>
    );
}

export default AdminSettingsAccountPage;
