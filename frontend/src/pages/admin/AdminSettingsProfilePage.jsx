import { toast } from "sonner";

function AdminSettingsProfilePage() {
    function handleSubmit(event) {
        event.preventDefault();
        toast.info("O perfil será ligado ao servidor numa fase posterior.");
    }

    return (
        <div className="admin-page admin-settings-page">
            <section className="admin-page__intro">
                <div>
                    <p className="admin-eyebrow">DEFINIÇÕES</p>
                    <h2>Perfil</h2>
                    <p>Informação pública da conta administrativa.</p>
                </div>
            </section>
            <section className="admin-card admin-settings-card">
                <form onSubmit={handleSubmit}>
                    <label className="admin-field">
                        <span>Nome de apresentação</span>
                        <input defaultValue="Administrador" />
                    </label>
                    <label className="admin-field">
                        <span>E-mail</span>
                        <input type="email" defaultValue="admin@geoguess.ao" />
                    </label>
                    <label className="admin-field">
                        <span>Biografia</span>
                        <textarea
                            defaultValue="Gestão da plataforma GeoGuess Angola."
                            rows={4}
                        />
                    </label>
                    <button className="admin-button admin-button--primary">
                        Guardar alterações
                    </button>
                </form>
            </section>
        </div>
    );
}

export default AdminSettingsProfilePage;
