import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
    Check,
    Flag,
    LoaderCircle,
    MapPin,
    Trophy,
} from "lucide-react";
import {
    Link,
    useNavigate,
    useOutletContext,
    useParams,
} from "react-router-dom";
import { toast } from "sonner";
import useActiveSession from "../../hooks/useActiveSession";
import {
    CircleMarker,
    MapContainer,
    Popup,
    TileLayer,
    useMapEvents,
} from "react-leaflet";
import { useAuth } from "../../hooks/useAuth";
import useGameEffects from "../../hooks/useGameEffects";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import MapResizeObserver from "../../components/MapResizeObserver/MapResizeObserver";
import PanelResizeButton from "../../components/PanelResizeButton/PanelResizeButton";
import {
    advanceMultiplayerRound,
    getMultiplayerMatch,
    getMultiplayerResults,
    leaveMultiplayerRoom,
    submitMultiplayerGuess,
} from "../../services/multiplayerService";
import { getApiErrorMessage } from "../../utils/apiErrors";
import "leaflet/dist/leaflet.css";
import "./MultiplayerPage.css";

function GuessMapClick({ onSelect, disabled }) {
    useMapEvents({
        click(event) {
            if (disabled) return;
            onSelect({
                latitude: event.latlng.lat,
                longitude: event.latlng.lng,
            });
        },
    });
    return null;
}

function ActiveRound({
    roomCode,
    match,
    round,
    isHost,
    onRefresh,
    playSound,
    unlockAudio,
}) {
    const navigate = useNavigate();
    const { setGameStatus } = useOutletContext();
    const { registerActiveSession, clearActiveSession } = useActiveSession();
    const matchExpired = match.seconds_remaining <= 0;
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [guessResult, setGuessResult] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isAdvancing, setIsAdvancing] = useState(false);
    const [isLeaving, setIsLeaving] = useState(false);
    const [expandedPanel, setExpandedPanel] = useState(null);
    const lastCountdownBeepRef = useRef(null);
    const leaveStateRef = useRef({
        isLeaving: false,
        isSubmitting: false,
        isAdvancing: false,
    });
    useLayoutEffect(() => {
        leaveStateRef.current = { isLeaving, isSubmitting, isAdvancing };
    }, [isAdvancing, isLeaving, isSubmitting]);

    const handleLocationSelect = useCallback(
        (location) => {
            unlockAudio();
            setSelectedLocation(location);
        },
        [unlockAudio]
    );
    const toggleExpandedPanel = (panel) => {
        setExpandedPanel((currentPanel) =>
            currentPanel === panel ? null : panel
        );
    };

    useEffect(() => {
        if (
            round.status !== "active" ||
            !Number.isFinite(match.seconds_remaining) ||
            match.seconds_remaining > 10
        ) {
            lastCountdownBeepRef.current = null;
            return;
        }

        if (match.seconds_remaining < 0) return;

        const cueKey = `${round.id}:${match.seconds_remaining}`;
        if (lastCountdownBeepRef.current === cueKey) return;

        lastCountdownBeepRef.current = cueKey;
        playSound("countdown");
    }, [match.seconds_remaining, playSound, round.id, round.status]);

    async function handleSubmitGuess() {
        if (!round || !selectedLocation || isSubmitting) return;
        setIsSubmitting(true);
        try {
            const result = await submitMultiplayerGuess(round.id, selectedLocation);
            setGuessResult(result);
            await onRefresh();
        } catch (error) {
            toast.error(getApiErrorMessage(error, "Não foi possível submeter o palpite."));
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleAdvance() {
        if (!match?.id || isAdvancing) return;
        setIsAdvancing(true);
        try {
            await advanceMultiplayerRound(match.id);
            setGuessResult(null);
            setSelectedLocation(null);
            await onRefresh();
        } catch (error) {
            toast.error(getApiErrorMessage(error, "A ronda ainda não pode avançar."));
        } finally {
            setIsAdvancing(false);
        }
    }

    const multiplayerSessionId = `multiplayer:${roomCode}`;
    const leaveCurrentMatch = useCallback(async () => {
        if (
            leaveStateRef.current.isLeaving ||
            leaveStateRef.current.isSubmitting ||
            leaveStateRef.current.isAdvancing
        ) {
            throw new Error(
                "Aguarda pela operação actual antes de sair da partida."
            );
        }
        setIsLeaving(true);
        try {
            await leaveMultiplayerRoom(roomCode);
        } finally {
            setIsLeaving(false);
        }
    }, [roomCode]);

    useEffect(() => {
        if (match.status !== "in_progress") {
            clearActiveSession(multiplayerSessionId);
            return undefined;
        }

        registerActiveSession({
            id: multiplayerSessionId,
            abandon: leaveCurrentMatch,
            confirmationMessage:
                "Vais sair da partida multiplayer e deixar a sala.",
            failureMessage:
                "Não foi possível sair da partida multiplayer. Continuas na sala.",
        });
        return () => clearActiveSession(multiplayerSessionId);
    }, [
        clearActiveSession,
        leaveCurrentMatch,
        match.status,
        multiplayerSessionId,
        registerActiveSession,
    ]);

    const handleLeave = useCallback(() => {
        navigate("/games", { replace: true });
    }, [navigate]);

    useEffect(() => {
        setGameStatus({
            currentRound: round.round_number,
            totalRounds: match.total_rounds,
            secondsLeft:
                round.status === "active" ? match.seconds_remaining : null,
            onAbandon: handleLeave,
            actionLabel: isLeaving ? "A sair..." : "Sair da partida",
            actionDisabled: isLeaving || isSubmitting || isAdvancing,
        });
    }, [
        handleLeave,
        isAdvancing,
        isLeaving,
        isSubmitting,
        match.seconds_remaining,
        match.total_rounds,
        round.round_number,
        round.status,
        setGameStatus,
    ]);

    useEffect(
        () => () => setGameStatus(null),
        [setGameStatus]
    );

    return (
        <main className="multiplayer-page multiplayer-page--active">
            <header className="multiplayer-page__topbar">
                <Badge variant="outline">Sala {roomCode}</Badge>
            </header>

            <div
                className={`multiplayer-page__layout${expandedPanel ? ` multiplayer-page__layout--${expandedPanel}-expanded` : ""}`}
            >
                <section className="multiplayer-page__landscape">
                    <div className="multiplayer-page__intro">
                        <div className="multiplayer-page__panel-toolbar">
                            <span className="app-page__eyebrow"><MapPin size={14} /> DESAFIO MULTIPLAYER</span>
                            <PanelResizeButton
                                label="imagem"
                                expanded={expandedPanel === "landscape"}
                                onClick={() => toggleExpandedPanel("landscape")}
                            />
                        </div>
                        <h1>Onde fica este lugar?</h1>
                        <p>Marca no mapa a localização desta paisagem. Vence quem acumular mais pontos.</p>
                    </div>
                    <img src={round.image_url} alt="Paisagem angolana da ronda" />
                    {guessResult && (
                        <div className="multiplayer-page__feedback" role="status">
                            <Check size={17} /> Palpite registado: {guessResult.score} pontos
                        </div>
                    )}
                    {(guessResult?.location_name ||
                        (round.status === "completed" &&
                            round.location_name)) && (
                        <div className="multiplayer-page__location-reveal">
                            <span>Esta imagem mostra</span>
                            <strong>
                                {guessResult?.location_name ||
                                    round.location_name}
                            </strong>
                            <span>
                                Província de{" "}
                                {guessResult?.province || round.province}
                            </span>
                        </div>
                    )}
                </section>

                <section className="multiplayer-page__map-section">
                    <div className="multiplayer-page__map-heading">
                        <h2>{round.status === "completed" ? "Ronda concluída" : "Escolhe a localização"}</h2>
                        <span>{match.participants.length} jogadores na sala</span>
                        <PanelResizeButton
                            label="mapa"
                            expanded={expandedPanel === "map"}
                            onClick={() => toggleExpandedPanel("map")}
                        />
                    </div>
                    <div className="multiplayer-page__map">
                        <MapContainer center={[-12.5, 18.5]} zoom={5} scrollWheelZoom className="multiplayer-page__leaflet">
                            <MapResizeObserver />
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            <GuessMapClick
                                onSelect={handleLocationSelect}
                                disabled={
                                    Boolean(guessResult) ||
                                    isSubmitting ||
                                    matchExpired ||
                                    round.status !== "active"
                                }
                            />
                            {selectedLocation && (
                                <CircleMarker
                                    center={[selectedLocation.latitude, selectedLocation.longitude]}
                                    radius={9}
                                    pathOptions={{ color: "#FFFFFF", fillColor: "#FFC629", fillOpacity: 1 }}
                                >
                                    <Popup>O teu palpite</Popup>
                                </CircleMarker>
                            )}
                        </MapContainer>
                    </div>
                    {selectedLocation && !guessResult && (
                        <Button
                            onClick={handleSubmitGuess}
                            disabled={
                                isSubmitting ||
                                matchExpired ||
                                round.status !== "active"
                            }
                        >
                            {isSubmitting ? <LoaderCircle className="animate-spin" /> : <MapPin />}
                            {matchExpired ? "A terminar partida..." : "Confirmar palpite"}
                        </Button>
                    )}
                    {round.status === "completed" && isHost && (
                        <Button onClick={handleAdvance} disabled={isAdvancing}>
                            {isAdvancing ? <LoaderCircle className="animate-spin" /> : <Flag />}
                            {round.round_number >= match.total_rounds
                                ? "Ver resultados"
                                : "Próxima ronda"}
                        </Button>
                    )}
                    {round.status === "active" && !guessResult && (
                        <p className="multiplayer-page__waiting">
                            {matchExpired
                                ? "Tempo esgotado. A calcular resultados..."
                                : "A partida avança quando todos os jogadores submeterem."}
                            {isSubmitting ? <LoaderCircle className="animate-spin" size={15} /> : null}
                        </p>
                    )}
                    {round.status === "completed" && !isHost && (
                        <p className="multiplayer-page__waiting">À espera do anfitrião para avançar.</p>
                    )}
                </section>
            </div>
        </main>
    );
}

function MultiplayerPage() {
    const { roomCode } = useParams();
    const { user } = useAuth();
    const { registerActiveSession, clearActiveSession } = useActiveSession();
    const {
        playSound,
        unlockAudio,
        celebrate,
    } = useGameEffects();
    const [clockNow, setClockNow] = useState(() => Date.now());
    const expiryRefreshRef = useRef(null);
    const celebratedMatchRef = useRef(null);
    const matchQuery = useQuery({
        queryKey: ["multiplayer", "match", roomCode],
        queryFn: ({ signal }) => getMultiplayerMatch(roomCode, { signal }),
        refetchInterval: (query) =>
            query.state.data?.status === "in_progress" ? 3000 : false,
        retry: false,
    });
    const { refetch: refetchMatch } = matchQuery;
    const match = matchQuery.data;
    const rounds = match?.rounds ?? [];
    const round = rounds[rounds.length - 1];
    const isHost = match?.host_username === user?.username;
    const isCompleted = match?.status === "completed";
    const elapsedSinceMatchRefresh = Math.max(
        0,
        Math.floor((clockNow - matchQuery.dataUpdatedAt) / 1000)
    );
    const roundSecondsLeft =
        match?.status === "in_progress" &&
        Number.isFinite(match.seconds_remaining)
            ? Math.max(
                  0,
                  match.seconds_remaining - elapsedSinceMatchRefresh
              )
            : null;
    const pendingSessionId = `multiplayer-pending:${roomCode}`;
    const shouldGuardPendingMatch = Boolean(
        roomCode &&
            matchQuery.error?.response?.status !== 404 &&
            !match
    );
    const leavePendingMatch = useCallback(
        () => leaveMultiplayerRoom(roomCode),
        [roomCode]
    );

    useEffect(() => {
        if (!shouldGuardPendingMatch) {
            clearActiveSession(pendingSessionId);
            return undefined;
        }

        registerActiveSession({
            id: pendingSessionId,
            abandon: leavePendingMatch,
            confirmationMessage:
                "Vais sair da partida multiplayer e deixar a sala.",
            failureMessage:
                "Não foi possível sair da partida multiplayer. Continuas na sala.",
        });
        return () => clearActiveSession(pendingSessionId);
    }, [
        clearActiveSession,
        leavePendingMatch,
        pendingSessionId,
        registerActiveSession,
        shouldGuardPendingMatch,
    ]);

    useEffect(() => {
        if (match?.status !== "in_progress") return undefined;

        const intervalId = window.setInterval(
            () => setClockNow(Date.now()),
            1000
        );
        return () => window.clearInterval(intervalId);
    }, [match?.id, match?.status]);

    useEffect(() => {
        if (
            match?.status !== "in_progress" ||
            round?.status !== "active" ||
            roundSecondsLeft !== 0 ||
            expiryRefreshRef.current === `${match.id}:${round.id}`
        ) {
            return;
        }

        expiryRefreshRef.current = `${match.id}:${round.id}`;
        refetchMatch();
    }, [
        match?.id,
        match?.status,
        round?.id,
        round?.status,
        roundSecondsLeft,
        refetchMatch,
    ]);

    const resultsQuery = useQuery({
        queryKey: ["multiplayer", "results", match?.id],
        queryFn: ({ signal }) => getMultiplayerResults(match.id, { signal }),
        enabled: Boolean(match?.id && isCompleted),
        retry: false,
    });

    useEffect(() => {
        const results = resultsQuery.data?.results ?? [];
        if (
            !isCompleted ||
            !match?.id ||
            !user?.username ||
            celebratedMatchRef.current === match.id ||
            !results.some(
                (entry) => entry.username === user.username && entry.rank === 1
            )
        ) {
            return;
        }

        celebratedMatchRef.current = match.id;
        celebrate("winner");
    }, [
        celebrate,
        isCompleted,
        match?.id,
        resultsQuery.data,
        user?.username,
    ]);

    if (matchQuery.isLoading) {
        return <main className="multiplayer-page"><p role="status">A ligar à partida...</p></main>;
    }

    if (matchQuery.isError || !match) {
        return (
            <main className="multiplayer-page">
                <Card className="multiplayer-page__message">
                    <h1>Partida indisponível</h1>
                    <p>Não foi possível carregar a sala {roomCode}.</p>
                    <Button asChild variant="outline"><Link to="/games">Voltar aos jogos</Link></Button>
                </Card>
            </main>
        );
    }

    if (isCompleted) {
        const results = resultsQuery.data?.results ?? [];
        return (
            <main className="multiplayer-page">
                <header className="multiplayer-page__topbar">
                    <Badge variant="gold"><Trophy size={13} /> RESULTADOS</Badge>
                </header>
                <Card className="multiplayer-page__results">
                    <h1>Partida concluída</h1>
                    <p>Sala {roomCode} · classificação final</p>
                    {resultsQuery.isLoading ? (
                        <p role="status">A calcular resultados...</p>
                    ) : resultsQuery.isError ? (
                        <p role="alert">Não foi possível carregar os resultados.</p>
                    ) : (
                        <ol>
                            {results.map((entry) => (
                                <li key={entry.username}>
                                    <strong>{entry.rank}</strong>
                                    <span>{entry.username}</span>
                                    <Badge variant={entry.rank === 1 ? "gold" : "outline"}>
                                        {entry.total_score.toLocaleString("pt-PT")} pts
                                    </Badge>
                                </li>
                            ))}
                        </ol>
                    )}
                    <Button asChild><Link to="/games">Jogar outra partida</Link></Button>
                </Card>
            </main>
        );
    }

    if (!round) {
        return <main className="multiplayer-page"><p role="status">A aguardar pela primeira ronda...</p></main>;
    }

    return (
        <ActiveRound
            key={round.id}
            roomCode={roomCode}
            match={{
                ...match,
                seconds_remaining:
                    roundSecondsLeft ?? match.seconds_remaining,
            }}
            round={round}
            isHost={isHost}
            onRefresh={matchQuery.refetch}
            playSound={playSound}
            unlockAudio={unlockAudio}
        />
    );
}

export default MultiplayerPage;
