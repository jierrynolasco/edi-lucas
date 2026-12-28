'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Video } from 'lucide-react';

const SLIDES = [
  {
    src: '/midia/boxe-tecnica.webp',
    alt: 'Edi Lucas demonstrando técnica de Boxe durante a aula',
    tag: 'Boxe • Técnica',
    titulo: 'Correção técnica e ritmo na prática',
  },
  {
    src: '/midia/boxe-turma.webp',
    alt: 'Turma completa de Boxe reunida ouvindo as instruções do treinador Edi Lucas',
    tag: 'Boxe • Turma',
    titulo: 'Ambiente acolhedor do zero ao avançado',
  },
  {
    src: '/midia/defesa-delas-turma.webp',
    alt: 'Grupo do projeto Ação Defesa Delas em posição de guarda no tatame',
    tag: 'Ação Defesa Delas',
    titulo: 'Turma reunida no projeto de defesa pessoal',
  },
  {
    src: '/midia/evento-corrida.webp',
    alt: 'Aquecimento coletivo conduzido ao ar livre antes de evento de corrida',
    tag: 'Evento • Condicionamento',
    titulo: 'Aquecimento coletivo em eventos ao ar livre',
  },
];

export default function GaleriaMidia() {
  const [index, setIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const [pausedHover, setPausedHover] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(true);

  const dragStartX = useRef(null);
  const videoRef = useRef(null);

  // Respeita prefers-reduced-motion para carrossel e vídeo
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!mq.matches) return;

    const timer = window.setTimeout(() => {
      setAutoplay(false);
      setVideoPlaying(false);
      if (videoRef.current) videoRef.current.pause();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!autoplay || pausedHover) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [autoplay, pausedHover]);

  function irPara(novoIndice) {
    const total = SLIDES.length;
    setIndex(((novoIndice % total) + total) % total);
  }

  function handlePointerDown(e) {
    dragStartX.current = e.clientX;
  }

  function handlePointerUp(e) {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(delta) > 42) {
      irPara(delta < 0 ? index + 1 : index - 1);
    }
  }

  function toggleVideo() {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setVideoPlaying(true);
    } else {
      el.pause();
      setVideoPlaying(false);
    }
  }

  const atual = SLIDES[index];

  return (
    <section id="galeria" className="lp-section">
      <div className="lp-container">
        <div className="lp-section-header lp-reveal">
          <span className="lp-section-kicker">Na prática</span>
          <h2 className="lp-section-title">Treinos, turmas e eventos reais</h2>
          <p className="lp-section-desc">
            Acompanhe um pouco da energia das aulas, dos projetos sociais e da rotina de
            treinos conduzidos por Edi Lucas.
          </p>
        </div>

        <div className="lp-gallery-layout lp-reveal">
          {/* Coluna principal: Carrossel 16:9 */}
          <div
            className="lp-carousel-card"
            onMouseEnter={() => setPausedHover(true)}
            onMouseLeave={() => setPausedHover(false)}
            onFocus={() => setPausedHover(true)}
            onBlur={() => setPausedHover(false)}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            role="region"
            aria-roledescription="carrossel"
            aria-label="Galeria de fotos de treinos e eventos"
          >
            <div className="lp-carousel-viewport">
              {SLIDES.map((slide, i) => (
                <div
                  key={slide.src}
                  className={`lp-carousel-slide ${i === index ? 'is-active' : ''}`}
                  aria-hidden={i !== index}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    className="lp-carousel-img"
                    draggable={false}
                  />
                </div>
              ))}

              <div className="lp-carousel-scrim" aria-hidden="true" />

              {/* Controles laterais */}
              <button
                type="button"
                onClick={() => irPara(index - 1)}
                aria-label="Foto anterior"
                className="lp-carousel-arrow lp-carousel-arrow--prev"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => irPara(index + 1)}
                aria-label="Próxima foto"
                className="lp-carousel-arrow lp-carousel-arrow--next"
              >
                <ChevronRight size={18} />
              </button>

              {/* Legenda inferior */}
              <div className="lp-carousel-caption">
                <div>
                  <span className="lp-carousel-tag">{atual.tag}</span>
                  <p className="lp-carousel-title">{atual.titulo}</p>
                </div>
                <div className="lp-carousel-meta">
                  <span className="lp-carousel-counter">
                    {index + 1} / {SLIDES.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAutoplay((v) => !v)}
                    aria-label={autoplay ? 'Pausar carrossel' : 'Reproduzir carrossel'}
                    className="lp-carousel-playbtn"
                  >
                    {autoplay ? <Pause size={13} /> : <Play size={13} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Indicadores */}
            <div className="lp-carousel-dots" role="tablist" aria-label="Selecionar foto">
              {SLIDES.map((slide, i) => (
                <button
                  key={slide.src}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Ver foto ${i + 1}: ${slide.titulo}`}
                  onClick={() => irPara(i)}
                  className={`lp-carousel-dot ${i === index ? 'is-active' : ''}`}
                />
              ))}
            </div>
          </div>

          {/* Coluna lateral: Vídeo vertical 9:16 */}
          <div className="lp-reel-card">
            <div className="lp-reel-frame">
              <video
                ref={videoRef}
                src="/midia/treino-vertical.mp4"
                poster="/midia/boxe-tecnica.webp"
                className="lp-reel-video"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-label="Vídeo vertical de treino real"
              />
              <div className="lp-reel-scrim" aria-hidden="true" />

              <div className="lp-reel-top">
                <span className="lp-reel-badge">
                  <Video size={12} />
                  Treino em ação
                </span>
                <button
                  type="button"
                  onClick={toggleVideo}
                  aria-label={videoPlaying ? 'Pausar vídeo' : 'Reproduzir vídeo'}
                  className="lp-reel-toggle"
                >
                  {videoPlaying ? <Pause size={14} /> : <Play size={14} />}
                </button>
              </div>

              <div className="lp-reel-caption">
                <p>Energia real das aulas</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
