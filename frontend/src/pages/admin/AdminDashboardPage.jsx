import { Activity, Camera, MapPinned, UsersRound } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useOutletContext } from "react-router-dom";
import {
    getAdminLocations,
    getAdminUsers,
} from "../../services/adminService";
import { getApiErrorMessage } from "../../utils/apiErrors";
import { adminQueryKeys } from "../../utils/queryKeys";

const countFormatter = new Intl.NumberFormat("pt-PT");

const activityValues = [8, 14, 11, 23, 18, 30, 26, 42, 37, 56, 49, 64];
const activityHours = [
    "08h",
    "09h",
    "10h",
    "11h",
    "12h",
    "13h",
    "14h",
    "15h",
    "16h",
    "17h",
    "18h",
    "19h",
];
const chartPoints = activityValues.map((value, index) => ({
    x: 52 + index * 56,
    y: 158 - (value / 70) * 124,
}));
const chartLine = chartPoints
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`)
    .join(" ");
const chartArea = `${chartLine} L ${chartPoints.at(-1).x} 166 L ${chartPoints[0].x} 166 Z`;

function AdminDashboardPage() {
    const { access } = useOutletContext();
    const canViewUsers =
        access.is_superuser || access.permissions.includes("auth.view_user");
    const canViewLocations =
        access.is_superuser ||
        access.permissions.includes("game.view_geolocation");
    const canViewImages =
        canViewLocations &&
        (access.is_superuser ||
            access.permissions.includes("game.view_locationimage"));

    const usersQuery = useQuery({
        queryKey: adminQueryKeys.users({ limit: 1, offset: 0 }),
        queryFn: ({ signal }) =>
            getAdminUsers({ limit: 1, offset: 0 }, signal),
        enabled: canViewUsers,
        retry: false,
    });
    const locationsQuery = useQuery({
        queryKey: adminQueryKeys.locations(),
        queryFn: ({ signal }) => getAdminLocations(signal),
        enabled: canViewLocations,
        retry: false,
    });

    const activeLocations =
        locationsQuery.data?.filter((location) => location.is_active) ?? [];
    const activeImageCount = activeLocations.reduce(
        (count, location) =>
            count +
            location.images.filter((image) => image.is_active).length,
        0,
    );
    const summary = [
        ...(canViewUsers
            ? [
                  {
                      label: "Utilizadores",
                      description: "Contas registadas",
                      value: usersQuery.data?.count,
                      query: usersQuery,
                      icon: UsersRound,
                    },
                ]
            : []),
        ...(canViewLocations
            ? [
                  {
                      label: "Localidades activas",
                      description: "Disponíveis no jogo",
                      value: activeLocations.length,
                      query: locationsQuery,
                      icon: MapPinned,
                    },
                ]
            : []),
        ...(canViewImages
            ? [
                  {
                      label: "Imagens activas",
                      description: "Em localidades activas",
                      value: activeImageCount,
                      query: locationsQuery,
                      icon: Camera,
                    },
                ]
            : []),
    ];

    function formatCount(query, value) {
        if (query.isPending) return "…";
        if (query.isError || value === undefined) return "—";
        return countFormatter.format(value);
    }

    return (
        <div className="admin-page">
            <section className="admin-page__intro">
                <div>
                    <p className="admin-eyebrow">VISÃO GERAL</p>
                    <h2>Bem-vindo ao painel</h2>
                    <p>
                        Os totais são carregados da API conforme as permissões
                        da tua conta.
                    </p>
                </div>
            </section>

            {summary.length > 0 ? (
                <section className="admin-stat-grid" aria-label="Resumo">
                    {summary.map(
                        ({ label, description, value, query, icon: Icon }) => (
                    <article className="admin-card admin-stat" key={label}>
                        <div className="admin-stat__top">
                            <span>{label}</span>
                            <Icon size={18} aria-hidden="true" />
                        </div>
                        <strong>{formatCount(query, value)}</strong>
                        <small>
                            {query.isError
                                ? getApiErrorMessage(
                                      query.error,
                                      "Não foi possível carregar.",
                                  )
                                : description}
                        </small>
                        {query.isError && (
                            <button
                                className="admin-stat__retry"
                                type="button"
                                onClick={() => query.refetch()}
                            >
                                Tentar novamente
                            </button>
                        )}
                    </article>
                        ),
                    )}
                </section>
            ) : (
                <p className="admin-card admin-dashboard-note">
                    A tua conta não tem permissões de leitura para apresentar
                    estatísticas.
                </p>
            )}

            <section className="admin-card admin-activity">
                <div className="admin-card__heading admin-activity__heading">
                    <div className="admin-card__icon">
                        <Activity size={18} aria-hidden="true" />
                    </div>
                    <div>
                        <h3>Jogadores activos hoje</h3>
                        <p>Actividade por hora · dados de demonstração</p>
                    </div>
                    <strong className="admin-activity__total">64</strong>
                </div>
                <svg
                    className="admin-activity__chart"
                    viewBox="0 0 720 205"
                    role="img"
                    aria-label="Gráfico de jogadores activos por hora, das 08 às 19 horas"
                >
                    <defs>
                        <linearGradient
                            id="admin-activity-fill"
                            x1="0"
                            x2="0"
                            y1="0"
                            y2="1"
                        >
                            <stop
                                offset="0%"
                                stopColor="var(--admin-accent)"
                                stopOpacity="0.22"
                            />
                            <stop
                                offset="100%"
                                stopColor="var(--admin-accent)"
                                stopOpacity="0"
                            />
                        </linearGradient>
                    </defs>
                    {[0, 20, 40, 60].map((value) => {
                        const y = 158 - (value / 70) * 124;
                        return (
                            <g key={value}>
                                <line
                                    x1="40"
                                    x2="680"
                                    y1={y}
                                    y2={y}
                                    className="admin-activity__grid"
                                />
                                <text
                                    x="28"
                                    y={y + 4}
                                    className="admin-activity__axis-label"
                                    textAnchor="end"
                                >
                                    {value}
                                </text>
                            </g>
                        );
                    })}
                    <path d={chartArea} fill="url(#admin-activity-fill)" />
                    <path d={chartLine} className="admin-activity__line" />
                    {chartPoints.map(({ x, y }, index) => (
                        <g key={activityHours[index]}>
                            <circle
                                cx={x}
                                cy={y}
                                r="3.5"
                                className="admin-activity__point"
                            />
                            <text
                                x={x}
                                y="190"
                                className="admin-activity__axis-label"
                                textAnchor="middle"
                            >
                                {activityHours[index]}
                            </text>
                        </g>
                    ))}
                </svg>
            </section>

            <section className="admin-card admin-dashboard-note">
                <p className="admin-eyebrow">CONTEÚDO DO JOGO</p>
                <h3>Gere utilizadores e localidades</h3>
                <p>
                    Usa o menu lateral para consultar utilizadores ou preparar
                    localidades e imagens para o jogo.
                </p>
            </section>
        </div>
    );
}

export default AdminDashboardPage;
