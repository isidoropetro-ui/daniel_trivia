import { useState, useEffect, useRef } from 'react';
import './index.css';

// Configurações do jogo
const MAX_LEVELS = 10;
const SEQUENCE_SPEED = 800; // ms per item

// Elenco de craques. O primeiro card é o Rei Pelé.
const BUTTONS = [
  { id: 0, name: 'Pelé', image: '/players/pele.jpg', soundFreq: 329.63 },
  { id: 1, name: 'Messi', image: '/players/messi.jpg', soundFreq: 261.63 },
  { id: 2, name: 'CR7', image: '/players/cr7.jpg', soundFreq: 392.00 },
  { id: 3, name: 'Neymar', image: '/players/neymar.jpg', soundFreq: 440.00 },
  { id: 4, name: 'Ronaldo', image: '/players/ronaldo.jpg', soundFreq: 293.66 },
  { id: 5, name: 'Ronaldinho', image: '/players/ronaldinho.jpg', soundFreq: 349.23 },
  { id: 6, name: 'Zico', image: '/players/zico.jpg', soundFreq: 466.16 },
  { id: 7, name: 'Romário', image: '/players/romario.jpg', soundFreq: 523.25 },
  { id: 8, name: 'Mbappé', image: '/players/mbappe.jpg', soundFreq: 587.33 },
  { id: 9, name: 'Garrincha', image: '/players/garrincha.jpg', soundFreq: 622.25 },
];

// Quantos jogadores ficam disponíveis no tabuleiro em cada nível.
// Níveis 1-3: 4 craques | 4-6: 6 craques | 7-10: 8 craques.
const playersForLevel = (lvl: number): number => {
  if (lvl <= 3) return 4;
  if (lvl <= 6) return 6;
  return 8;
};

type Player = (typeof BUTTONS)[number];

// Embaralha (Fisher-Yates) sem mutar o array original.
const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Sorteia quais craques entram no tabuleiro deste nível, em ordem aleatória.
const pickBoardPlayers = (lvl: number): Player[] =>
  shuffle(BUTTONS).slice(0, playersForLevel(lvl));

// Narrações reais do Galvão Bueno (MyInstants) — uma diferente por nível acertado.
// URLs verificadas individualmente (HTTP 200).
const GALVAO_SOUNDS = [
  'https://www.myinstants.com/media/sounds/haja-coracao.mp3',                                              // Nível 1
  'https://www.myinstants.com/media/sounds/olha-a-graca-do-menino.mp3',                                    // Nível 2
  'https://www.myinstants.com/media/sounds/pode-isso-arnaldo.mp3',                                         // Nível 3
  'https://www.myinstants.com/media/sounds/galvao-bueno-fabrica-de-pao.mp3',                               // Nível 4
  'https://www.myinstants.com/media/sounds/ai-na-sequencia-tem-a-turma-do-didi-galvao.mp3',               // Nível 5
  'https://www.myinstants.com/media/sounds/sai-que-e-sua-tafarel.mp3',                                     // Nível 6
  'https://www.myinstants.com/media/sounds/galvao-bueno_-olha-o-que-aconteceu-olha-o-que-aconteceu_160k.mp3', // Nível 7
  'https://www.myinstants.com/media/sounds/e-la-vem-mais-galvao-bueno-luideverso.mp3',                    // Nível 8
  'https://www.myinstants.com/media/sounds/e-penta-por-galvao-bueno.mp3',                                  // Nível 9
];

type GameState = 'idle' | 'playing' | 'asking' | 'gameover' | 'victory';

function App() {
  const [gameState, setGameState] = useState<GameState>('idle');
  const [level, setLevel] = useState(1);
  const [sequence, setSequence] = useState<number[]>([]);
  const [boardPlayers, setBoardPlayers] = useState<Player[]>(() => pickBoardPlayers(1));
  const [activeBtn, setActiveBtn] = useState<number | null>(null);
  const [question, setQuestion] = useState<{ text: string, answer: number } | null>(null);

  // Audio Context Ref (Lazy initialized to bypass browser auto-play policies)
  const audioCtx = useRef<AudioContext | null>(null);

  // Áudios fixos do Galvão: gol final (vitória) e erro.
  const audioGol = useRef(new Audio('https://www.myinstants.com/media/sounds/tetra.mp3'));
  const audioErrou = useRef(new Audio('https://www.myinstants.com/media/sounds/haja-coracao.mp3'));
  // Som de acerto: trocado a cada nível.
  const audioAcerto = useRef(new Audio(GALVAO_SOUNDS[0]));

  const initAudio = () => {
    if (!audioCtx.current) {
      audioCtx.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtx.current.state === 'suspended') {
      audioCtx.current.resume();
    }
  };

  const playTone = (freq: number, duration = 300) => {
    initAudio();
    if (!audioCtx.current) return;

    const oscillator = audioCtx.current.createOscillator();
    const gainNode = audioCtx.current.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.value = freq;

    gainNode.gain.setValueAtTime(0.5, audioCtx.current.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.current.currentTime + duration / 1000);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.current.destination);

    oscillator.start();
    oscillator.stop(audioCtx.current.currentTime + duration / 1000);
  };

  // Toca a narração do Galvão correspondente ao nível recém-acertado.
  const playGalvaoForLevel = (lvl: number) => {
    const url = GALVAO_SOUNDS[(lvl - 1) % GALVAO_SOUNDS.length];
    audioAcerto.current.src = url;
    audioAcerto.current.currentTime = 0;
    audioAcerto.current.play().catch(() => console.log('Áudio de acerto bloqueado ou ausente.'));
  };

  const startGame = (newLevel = 1) => {
    initAudio();
    setLevel(newLevel);

    // Sorteia o elenco do tabuleiro deste nível, em ordem aleatória.
    const board = pickBoardPlayers(newLevel);
    setBoardPlayers(board);

    // Nível 1 começa com 3 itens e cresce a cada nível.
    // A sequência guarda IDs dos craques sorteados (não posições).
    const seqLength = newLevel + 2;
    const newSeq = Array.from(
      { length: seqLength },
      () => board[Math.floor(Math.random() * board.length)].id
    );

    setSequence(newSeq);
    setGameState('playing');
    setQuestion(null);
  };

  useEffect(() => {
    if (gameState === 'playing' && sequence.length > 0) {
      let i = 0;

      const interval = setInterval(() => {
        const btnId = sequence[i];
        setActiveBtn(btnId);
        playTone(BUTTONS[btnId].soundFreq);

        setTimeout(() => setActiveBtn(null), SEQUENCE_SPEED / 2);

        i++;
        if (i >= sequence.length) {
          clearInterval(interval);
          setTimeout(() => {
            generateQuestion(sequence);
            setGameState('asking');
          }, SEQUENCE_SPEED);
        }
      }, SEQUENCE_SPEED);

      return () => clearInterval(interval);
    }
  }, [gameState, sequence]);

  const generateQuestion = (seq: number[]) => {
    // Escolhe aleatoriamente uma pergunta sobre a sequência
    const types = [
      { text: "Qual foi o PRIMEIRO jogador que acendeu?", index: 0 },
      { text: "Qual foi o ÚLTIMO jogador que acendeu?", index: seq.length - 1 },
      { text: "Qual foi o 2º jogador da sequência?", index: 1 },
      { text: `Qual foi o ${seq.length - 1}º jogador da sequência?`, index: seq.length - 2 }
    ];

    // Para níveis mais baixos, não sorteia perguntas avançadas
    const maxQuestionType = level === 1 ? 2 : types.length;
    const chosen = types[Math.floor(Math.random() * maxQuestionType)];

    setQuestion({
      text: chosen.text,
      answer: seq[chosen.index]
    });
  };

  const handlePlayerClick = (id: number) => {
    if (gameState !== 'asking' || !question) return;

    // Visual feedback
    setActiveBtn(id);
    setTimeout(() => setActiveBtn(null), 300);

    if (id === question.answer) {
      // Acertou! Sem bipes sintéticos — só a voz do Galvão Bueno.
      if (level >= MAX_LEVELS) {
        setGameState('victory');
        audioGol.current.play().catch(() => console.log('Áudio gol ausente ou bloqueado.'));
      } else {
        // Toca a narração do Galvão específica deste nível.
        playGalvaoForLevel(level);

        setTimeout(() => {
          startGame(level + 1);
        }, 2800); // Aguarda a narração do Galvão tocar antes da próxima fase
      }
    } else {
      // Wrong!
      playTone(150, 500); // Som de erro grave
      setGameState('gameover');
      audioErrou.current.play().catch(() => console.log('Áudio erro ausente ou bloqueado.'));
    }
  };

  const visiblePlayers = boardPlayers;

  return (
    <>
      <div className="game-header">
        <h1 className="game-title">DDD-67</h1>
        <p className="game-subtitle">Trivia da Memória - Edição Copa</p>
      </div>

      <div className="board-container">
        <div className={`simon-board count-${visiblePlayers.length}`}>
          {visiblePlayers.map((btn) => {
            return (
              <button
                key={btn.id}
                className={`simon-btn btn-${btn.id} ${activeBtn === btn.id ? 'active' : ''}`}
                onClick={() => handlePlayerClick(btn.id)}
                disabled={gameState !== 'asking'}
                aria-label={`Botão do ${btn.name}`}
              >
                <img src={btn.image} alt={btn.name} className="player-img" />
                <span className="player-name">{btn.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="hud">
        {gameState === 'idle' && (
          <button className="action-btn" onClick={() => startGame(1)}>
            Jogar Agora
          </button>
        )}

        {gameState === 'playing' && (
          <>
            <div className="level-text">Nível {level} de {MAX_LEVELS}</div>
            <p className="question-text" style={{ color: '#94a3b8' }}>
              Memorize a sequência...
            </p>
          </>
        )}

        {gameState === 'asking' && question && (
          <>
            <div className="level-text">Nível {level} de {MAX_LEVELS} — Atenção!</div>
            <p className="question-text">{question.text}</p>
          </>
        )}
      </div>

      {/* Overlays de Fim de Jogo */}
      {gameState === 'gameover' && (
        <div className="overlay">
          <h2 className="overlay-title lose">ERROU!</h2>
          <p className="overlay-text">Que pena, não foi dessa vez.</p>
          <button className="action-btn" onClick={() => startGame(1)}>
            Tentar Novamente
          </button>
        </div>
      )}

      {gameState === 'victory' && (
        <div className="overlay">
          <h2 className="overlay-title win">É CAMPEÃO!</h2>
          <p className="overlay-text">Haja coração! Você zerou os 10 níveis!</p>
          <button className="action-btn" onClick={() => startGame(1)}>
            Jogar de Novo
          </button>
        </div>
      )}
    </>
  );
}

export default App;
