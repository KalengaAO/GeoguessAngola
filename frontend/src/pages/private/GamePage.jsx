import { useCallback, useEffect, useState } from "react";
import {
    CircleMarker,
    MapContainer,
    Polyline,
    Popup,
    TileLayer,
    useMap,
    useMapEvents,
} from "react-leaflet";
import useActiveSession from "../../hooks/useActiveSession";
import MapResizeObserver from "../../components/MapResizeObserver/MapResizeObserver";
import PanelResizeButton from "../../components/PanelResizeButton/PanelResizeButton";
import {
    Link,
    useNavigate,
    useOutletContext,
    useParams,
} from "react-router-dom";
import useGameSession from "../../hooks/useGameSession";
import { abandonGame } from "../../services/gameService";
import "leaflet/dist/leaflet.css";
import "./GamePage.css";

function MapClickHandler({ onLocationSelect, disabled }) {
    useMapEvents({
        click(event) {
            if (disabled) return;
            onLocationSelect({
                latitude: event.latlng.lat,
                longitude: event.latlng.lng,
            });
        },
    });

    return null;
}

function ResultMapBounds({ selectedLocation, correctLocation }) {
    const map = useMap();

    useEffect(() => {
        if (!selectedLocation || !correctLocation) return;

        map.fitBounds(
            [
                [selectedLocation.latitude, selectedLocation.longitude],
                [correctLocation.latitude, correctLocation.longitude],
            ],
            { padding: [40, 40], maxZoom: 8 }
        );
    }, [map, selectedLocation, correctLocation]);

    return null;
}

function GamePage() {
    const { sessionId } = useParams();
    const navigate = useNavigate();
    const { setGameStatus } = useOutletContext();
    const { registerActiveSession, clearActiveSession } = useActiveSession();
    const [expandedPanel, setExpandedPanel] = useState(null);
    const {
        round,
        rounds,
        totalRounds,
        totalScore,
        selectedLocation,
        roundResult,
        secondsLeft,
        resultCountdown,
        isLoading,
        loadError,
        isSubmitting,
        isAdvancing,
        advanceFailed,
        isFinished,
        isLastRound,
        unlockAudio,
        setSelectedLocation,
        submitGuess,
        goToNextRound,
    } = useGameSession(sessionId);

    const handleLocationSelect = useCallback(
        (location) => {
            unlockAudio();
            setSelectedLocation(location);
        },
        [setSelectedLocation, unlockAudio]
    );
    function toggleExpandedPanel(panel) {
        setExpandedPanel((currentPanel) =>
            currentPanel === panel ? null : panel
        );
    }

    const activeGameId = `game:${sessionId}`;
    const hasActiveGame = Boolean(sessionId && !isFinished && !loadError);
    const abandonCurrentGame = useCallback(
        () => abandonGame(sessionId),
        [sessionId]
    );

    useEffect(() => {
        if (!hasActiveGame) {
            clearActiveSession(activeGameId);
            return undefined;
        }

        registerActiveSession({
            id: activeGameId,
            abandon: abandonCurrentGame,
            confirmationMessage:
                "A partida singular será abandonada e o progresso actual será perdido.",
            failureMessage:
                "Não foi possível abandonar a partida. Continuas no jogo.",
        });
        return () => clearActiveSession(activeGameId);
    }, [
        abandonCurrentGame,
        activeGameId,
        clearActiveSession,
        hasActiveGame,
        registerActiveSession,
    ]);

    const handleAbandon = useCallback(
        () => navigate("/games"),
        [navigate]
    );

    useEffect(() => {
        if (!round && !isFinished) {
            setGameStatus(null);
            return;
        }

        setGameStatus({
            currentRound: round?.number ?? totalRounds,
            totalRounds,
            score: totalScore,
            secondsLeft: isFinished ? null : secondsLeft,
            completed: isFinished,
            onAbandon: isFinished ? null : handleAbandon,
            actionLabel: "Abandonar partida",
            actionDisabled: isSubmitting || isAdvancing || isFinished,
        });
    }, [
        handleAbandon,
        isAdvancing,
        isFinished,
        isSubmitting,
        round,
        secondsLeft,
        setGameStatus,
        totalRounds,
        totalScore,
    ]);

    useEffect(
        () => () => setGameStatus(null),
        [setGameStatus]
    );
 
    if (isLoading) {
        return (
            <main className="game-page">
                <p className="game-page__message" role="status">
                    A carregar a partida...
                </p>
            </main>
        );
    }

    if (loadError || (!round && !isFinished)) {
        return (
            <main className="game-page">
                <div className="game-page__message">
                    <h1>Partida indisponível</h1>
                    <p>
                        Não foi possível recuperar esta partida. Inicia um novo
                        jogo a partir da área de jogos.
                    </p>
                    <Link to="/games" className="game-page__submit-button">
                        Voltar aos jogos
                    </Link>
                </div>
            </main>
        );
    }

    if (isFinished) {
        return (
            <main className="game-page">
                <section className="game-page__summary">
                    <p className="game-page__eyebrow">JORNADA CONCLUÍDA</p>
                    <h1>Partida concluída!</h1>
                    <p className="game-page__summary-total">
                        Pontuação final
                        <strong>{totalScore.toLocaleString("pt-PT")}</strong>
                    </p>
                    <ul className="game-page__summary-list">
                        {rounds.map((completedRound) => (
                            <li key={completedRound.id}>
                                <span>Ronda {completedRound.number}</span>
                                <span>
                                    {completedRound.timed_out
                                        ? "Tempo esgotado"
                                        : completedRound.distance_km != null
                                            ? `${completedRound.distance_km} km`
                                            : "Concluída"}
                                </span>
                                <strong>{completedRound.score ?? 0} pts</strong>
                            </li>
                        ))}
                    </ul>
                    <Link
                        to="/games"
                        className="game-page__submit-button"
                    >
                        Jogar outra partida
                    </Link>
                </section>
            </main>
        );
    }

    const correctLocation = roundResult?.correct_location;
    return (
        <main className="game-page">
            <section
                className={`game-page__content${expandedPanel ? ` game-page__content--${expandedPanel}-expanded` : ""}`}
            >
                <div className="game-page__landscape">
                    <div className="game-page__section-heading">
                        <div className="game-page__panel-heading">
                            <h1>Onde fica este lugar?</h1>
                            <PanelResizeButton
                                label="imagem"
                                expanded={expandedPanel === "landscape"}
                                onClick={() => toggleExpandedPanel("landscape")}
                            />
                        </div>
                        <p>
                            Observa a paisagem e identifica a sua localização
                            no mapa de Angola.
                        </p>
                    </div>
                    <div className="game-page__image-container">
                        <img
                            src={round.image_url}
                            alt="Paisagem angolana para identificação geográfica"
                            className="game-page__image"
                        />
                    </div>
                </div>

                <div className="game-page__map-section">
                    <div className="game-page__map-heading">
                        <div className="game-page__panel-heading">
                            <h2>
                                {roundResult
                                    ? "Comparação das localizações"
                                    : "Selecciona a localização"}
                            </h2>
                            <PanelResizeButton
                                label="mapa"
                                expanded={expandedPanel === "map"}
                                onClick={() => toggleExpandedPanel("map")}
                            />
                        </div>
                        <p>
                            {roundResult
                                ? "Compara o teu palpite com a localização verdadeira."
                                : "Clica no mapa para colocar o teu marcador."}
                        </p>
                    </div>

                    <div className="game-page__map">
                        <MapContainer
                            center={[-12.5, 18.5]}
                            zoom={5}
                            scrollWheelZoom
                            className="game-page__leaflet"
                        >
                            <MapResizeObserver />
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            <MapClickHandler
                                onLocationSelect={handleLocationSelect}
                                disabled={
                                    Boolean(roundResult) ||
                                    isSubmitting ||
                                    secondsLeft <= 0
                                }
                            />
                            {selectedLocation && (
                                <CircleMarker
                                    center={[
                                        selectedLocation.latitude,
                                        selectedLocation.longitude,
                                    ]}
                                    radius={9}
                                    pathOptions={{
                                        color: "#FFFFFF",
                                        fillColor: "#FFC629",
                                        fillOpacity: 1,
                                    }}
                                >
                                    <Popup>Localização escolhida</Popup>
                                </CircleMarker>
                            )}
                            {correctLocation && (
                                <CircleMarker
                                    center={[
                                        correctLocation.latitude,
                                        correctLocation.longitude,
                                    ]}
                                    radius={9}
                                    pathOptions={{
                                        color: "#FFFFFF",
                                        fillColor: "#16A34A",
                                        fillOpacity: 1,
                                    }}
                                >
                                    <Popup>Localização verdadeira</Popup>
                                </CircleMarker>
                            )}
                            {selectedLocation && correctLocation && (
                                <>
                                    <Polyline
                                        positions={[
                                            [
                                                selectedLocation.latitude,
                                                selectedLocation.longitude,
                                            ],
                                            [
                                                correctLocation.latitude,
                                                correctLocation.longitude,
                                            ],
                                        ]}
                                        pathOptions={{
                                            color: "#FFC629",
                                            weight: 3,
                                            dashArray: "8 8",
                                        }}
                                    />
                                    <ResultMapBounds
                                        selectedLocation={selectedLocation}
                                        correctLocation={correctLocation}
                                    />
                                </>
                            )}
                        </MapContainer>
                    </div>

                    {/* {selectedLocation && (
                        <div className="game-page__selection">
                            <span>Localização seleccionada</span>
                            <p>Latitude: {selectedLocation.latitude.toFixed(6)}</p>
                            <p>Longitude: {selectedLocation.longitude.toFixed(6)}</p>
                        </div>
                    )} */}

                    {roundResult && (
                        <div className="game-page__result">
                            <h2>Resultado da ronda</h2>
                            {roundResult.timed_out && (
                                <p className="game-page__result-note">
                                    O tempo terminou. Esta ronda não recebeu pontos.
                                </p>
                            )}
                            <div className="game-page__result-stats">
                                <div>
                                    <span>Distância</span>
                                    <strong>
                                        {roundResult.distance_km == null
                                            ? "—"
                                            : `${roundResult.distance_km} km`}
                                    </strong>
                                </div>
                                <div>
                                    <span>Pontuação</span>
                                    <strong>{roundResult.score} pontos</strong>
                                </div>
                            </div>
                            {correctLocation?.name && (
                                <div className="game-page__location-reveal">
                                    <span>Esta imagem mostra</span>
                                    <strong>{correctLocation.name}</strong>
                                    <span>
                                        Província de {correctLocation.province}
                                    </span>
                                </div>
                            )}
                            {correctLocation && (
                                <div className="game-page__map-legend">
                                    <span><i className="guess-marker" /> O teu palpite</span>
                                    <span><i className="correct-marker" /> Localização verdadeira</span>
                                </div>
                            )}
                            <p className="game-page__countdown">
                                {isAdvancing
                                    ? "A carregar a próxima ronda..."
                                    : `Avanço automático em ${resultCountdown}s`}
                            </p>
                            <button
                                type="button"
                                className="game-page__submit-button"
                                onClick={goToNextRound}
                                disabled={isAdvancing}
                            >
                                {isLastRound ? "Concluir partida" : "Próxima ronda"}
                            </button>
                        </div>
                    )}

                    {!roundResult && (
                        <button
                            type="button"
                            className="game-page__submit-button"
                            onClick={submitGuess}
                            disabled={
                                !selectedLocation ||
                                isSubmitting ||
                                secondsLeft <= 0
                            }
                        >
                            {isSubmitting
                                ? "A submeter..."
                                : secondsLeft <= 0
                                    ? "A registar fim do tempo..."
                                    : "Confirmar localização"}
                        </button>
                    )}
                    {advanceFailed && (
                        <p className="game-page__timeout-error" role="alert">
                            Não foi possível avançar. Tenta novamente.
                        </p>
                    )}
                </div>
            </section>
        </main>
    );
}

export default GamePage;
