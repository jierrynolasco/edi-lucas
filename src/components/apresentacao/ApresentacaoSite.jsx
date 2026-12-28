'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  GraduationCap,
  HeartPulse,
  Maximize2,
  Menu,
  Shield,
  Sparkles,
  Target,
  UserCheck,
  X,
} from 'lucide-react';
import { PROFISSIONAL, SERVICOS } from '@/lib/constants';
import GaleriaMidia from './GaleriaMidia';
import './apresentacao.css';

const DETALHES_MODALIDADE = {
  Boxe: {
    categoria: 'Combate & Condicionamento',
    descricao:
      'Treinos dinâmicos que unem técnica de golpes, movimentação, ritmo e evolução física com acompanhamento próximo.',
    icon: Target,
  },
  KAPAP: {
    categoria: 'Defesa Pessoal Real',
    descricao:
      'Sistema de defesa pessoal focado em reação objetiva, consciência situacional e confiança para o dia a dia.',
    icon: Shield,
  },
  Consultoria: {
    categoria: 'Planejamento Sob Medida',
    descricao:
      'Avaliação e direcionamento individualizado para o seu objetivo, com opção de acompanhamento online ou presencial.',
    icon: Activity,
  },
  Massoterapia: {
    categoria: 'Recuperação & Bem-estar',
    descricao:
      'Sessões voltadas para alívio de tensões musculares, recuperação pós-treino e mais conforto na rotina.',
    icon: HeartPulse,
  },
};

const DESTAQUES_SOBRE = [
  { valor: '+9 anos', label: 'Atuando na área' },
  { valor: '+800', label: 'Clientes atendidos' },
  { valor: '+40', label: 'Certificados de especialização' },
];

const AREAS_EXPERIENCIA = [
  'Treinamento funcional',
  'Boxe',
  'Musculação',
  'Kickboxing',
  'Personal fight',
  'Terapias manuais',
];

const CERTIFICADOS_EXEMPLOS = [
  'Avaliação antropométrica',
  'Prescrição magistral no emagrecimento e estética',
  'Especialista em volume de treino',
  'Métodos avançados de treinamento',
  'Prescrição nutricional',
  'Massagem modeladora e drenagem',
  'Liberação miofascial',
  'Ventosaterapia',
  'Elementos técnicos e táticos do Boxe',
  'Especialização no Boxe',
  'Metodologia de treino avançada',
];

const PROJETOS = [
  {
    id: 'boxe',
    titulo: 'Aula de Boxe',
    tag: 'Boxe • Turma',
    imagem: '/Box.jpeg',
    alt: 'Aula coletiva de Boxe ministrada por Edi Lucas',
    descricao:
      'Treino coletivo de Boxe com foco em técnica, movimentação, ritmo e condicionamento físico em grupo.',
    servicoAgendamento: 'Boxe',
    acaoAgendamento: 'Agendar Boxe',
    instagramUrl: 'https://www.instagram.com/p/DRwhxK1DpFf/?img_index=1',
    objectPosition: 'center 46%',
  },
  {
    id: 'defesa-pessoal-mulheres',
    titulo: 'Defesa Pessoal para Mulheres',
    tag: 'Projeto Especial',
    imagem: '/Defesa%20pessoal%20para%20mulheres.jpeg',
    alt: 'Projeto de Defesa Pessoal para Mulheres ministrado por Edi Lucas',
    descricao:
      'Projeto dedicado ao ensino de defesa pessoal para mulheres, trabalhando postura, consciência situacional e reação prática.',
    servicoAgendamento: 'KAPAP',
    acaoAgendamento: 'Agendar KAPAP',
    instagramUrl: 'https://www.instagram.com/stories/highlights/17873392707626589/',
    objectPosition: 'center 48%',
  },
];

const SLIDES_EMBLEMA = [
  {
    id: 'boxe',
    imagem: '/luvas-boxe-neon-v2.png',
    alt: 'Par de luvas de boxe pretas com acabamento neon ciano',
    frase: 'Bota a luva',
    compact: false,
  },
  {
    id: 'kapap',
    imagem: '/kapap-neon-v2.png',
    alt: 'Símbolo de defesa pessoal KAPAP preto fosco com acabamento neon ciano',
    frase: 'Força, técnica e consciência',
    compact: true,
  },
  {
    id: 'massoterapia',
    imagem: '/massoterapia-coracao-neon-v2.png',
    alt: 'Símbolo de coração com batimento cardíaco em preto fosco e neon ciano',
    frase: 'Recuperação & Bem-estar',
    compact: true,
  },
];

const SLIDES_LOOP = [...SLIDES_EMBLEMA, SLIDES_EMBLEMA[0]];

const ETAPAS = [
  {
    numero: '01',
    titulo: 'Escolha a modalidade',
    texto: 'Selecione entre Boxe, KAPAP, Consultoria ou Massoterapia e defina a opção ideal para você.',
  },
  {
    numero: '02',
    titulo: 'Selecione data e horário',
    texto: 'Consulte o calendário atualizado em tempo real e escolha um horário livre em Manhã, Tarde ou Noite.',
  },
  {
    numero: '03',
    titulo: 'Confirmação direta',
    texto: 'Envie seus dados e WhatsApp. Assim que aprovado, o horário entra na agenda com confirmação.',
  },
];

const LOCAIS_ATENDIMENTO = [
  {
    nome: 'Alpha Combat',
    tag: 'Boxe',
    descricao: 'Aulas de Boxe na unidade parceira ',
    instagramHandle: '@teamalpha.combat',
    instagramUrl: 'https://www.instagram.com/teamalpha.combat/',
  },
  {
    nome: 'Star Fitness',
    tag: 'Boxe',
    descricao: 'Aulas de Boxe na unidade parceira ',
    instagramHandle: '@star_fitnesss',
    instagramUrl: 'https://www.instagram.com/star_fitnesss/',
  },
  {
    nome: 'Valhala',
    tag: 'Boxe',
    descricao: 'Aulas de Boxe na unidade parceira Valhala.',
  },
  {
    nome: 'KAPAP — Turma ou Particular',
    tag: 'Defesa Pessoal',
    descricao: 'Defesa Pessoal IKO em turma regular ou treino individual focado.',
  },
  {
    nome: 'Online & Presencial',
    tag: 'Consultoria & Massoterapia',
    descricao: 'Atendimento remoto na Consultoria ou sessões presenciais sob agendamento.',
  },
];

const PARCEIROS = [
  {
    id: 'valhala',
    nome: 'Valhala',
    area: 'Boxe',
    logo: '/parceiros/valhala.webp',
    alt: 'Logo Valhala — Parceiro de Boxe',
    descricao: 'Unidade parceira onde também acontecem as aulas de Boxe.',
    href: '/agendamento?servico=Boxe&opcao=Valhala',
    cta: 'Agendar no Valhala',
  },
  {
    id: 'silwhany-moura',
    nome: 'Silwhany Moura',
    area: 'Nutricionista',
    logo: '/parceiros/silwhany-moura.webp',
    alt: 'Logo Silwhany Moura — Nutricionista',
    descricao: 'Acompanhamento nutricional estratégico alinhado ao seu objetivo de treino.',
  },
  {
    id: 'lais-correia',
    nome: 'Laís Correia',
    area: 'Fisioterapeuta',
    logo: '/parceiros/lais-correia.webp',
    alt: 'Logo Laís Correia — Fisioterapeuta',
    descricao: 'Prevenção de lesões, reabilitação e suporte de performance física.',
  },
  {
    id: 'massagem-relax',
    nome: 'Massagem Relax',
    area: 'Recuperação & Bem-estar',
    logo: '/parceiros/massagem-relax.webp',
    alt: 'Logo Massagem Relax',
    descricao: 'Cuidado complementar focado em relaxamento muscular e recuperação.',
  },
];

function InstagramIcon({ className }) {
  return (
    <svg
      className={className}
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export default function ApresentacaoSite() {
  const [menuAberto, setMenuAberto] = useState(false);
  const [filtroModalidade, setFiltroModalidade] = useState('Todas');
  const [imagemAmpliada, setImagemAmpliada] = useState(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [semTransicao, setSemTransicao] = useState(false);
  const [pausarSlide, setPausarSlide] = useState(false);

  const modalidadesVisiveis = useMemo(() => {
    if (filtroModalidade === 'Todas') return SERVICOS;
    return SERVICOS.filter((item) => item.id === filtroModalidade);
  }, [filtroModalidade]);

  useEffect(() => {
    if (pausarSlide) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setSemTransicao(false);
      setSlideIndex((prev) => (prev >= SLIDES_EMBLEMA.length ? 0 : prev + 1));
    }, 3800);

    return () => window.clearInterval(timer);
  }, [pausarSlide]);

  useEffect(() => {
    if (slideIndex !== SLIDES_EMBLEMA.length) return;
    const fallback = window.setTimeout(() => {
      setSemTransicao(true);
      setSlideIndex(0);
    }, 820);
    return () => window.clearTimeout(fallback);
  }, [slideIndex]);

  useEffect(() => {
    if (!semTransicao) return;
    const raf = window.requestAnimationFrame(() => {
      setSemTransicao(false);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [semTransicao]);

  function handleSlideTransitionEnd(event) {
    if (event.target !== event.currentTarget) return;
    if (slideIndex >= SLIDES_EMBLEMA.length) {
      setSemTransicao(true);
      setSlideIndex(0);
    }
  }

  function irParaSlide(idx) {
    setSemTransicao(false);
    setSlideIndex(Math.max(0, Math.min(idx, SLIDES_EMBLEMA.length - 1)));
  }

  const safeSlideIndex = Math.max(0, Math.min(slideIndex, SLIDES_EMBLEMA.length));

  useEffect(() => {
    if (!imagemAmpliada) return;
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setImagemAmpliada(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [imagemAmpliada]);

  useEffect(() => {
    const elementos = document.querySelectorAll('.lp-reveal');
    if (!elementos.length) return;

    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      elementos.forEach((el) => el.classList.add('lp-reveal-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('lp-reveal-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    elementos.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  function fecharMenu() {
    setMenuAberto(false);
  }

  return (
    <div className="lp-root">
      {/* Cabeçalho sticky */}
      <header className="lp-header">
        <div className="lp-container lp-header-inner">
          <a href="#inicio" className="lp-brand" onClick={fecharMenu}>
            <img
              src={PROFISSIONAL.logoPath}
              alt={`Logo ${PROFISSIONAL.nome}`}
              className="lp-brand-logo"
            />
            <span className="lp-brand-text">
              <span className="lp-brand-name">{PROFISSIONAL.nome}</span>
              <span className="lp-brand-sub">{PROFISSIONAL.titulo}</span>
            </span>
          </a>

          <nav className="lp-nav" aria-label="Navegação principal">
            <a href="#sobre" className="lp-nav-link">
              Sobre
            </a>
            <a href="#projetos" className="lp-nav-link">
              Projetos
            </a>
            <a href="#modalidades" className="lp-nav-link">
              Modalidades
            </a>
            <a href="#como-funciona" className="lp-nav-link">
              Como funciona
            </a>
            <a href="#locais" className="lp-nav-link">
              Atendimento
            </a>
          </nav>

          <div className="lp-header-actions">
            <Link href="/agendamento" className="lp-btn lp-btn-primary lp-btn-sm">
              <Calendar size={15} />
              Agendar agora
            </Link>
          </div>

          <button
            type="button"
            className="lp-menu-btn"
            onClick={() => setMenuAberto((prev) => !prev)}
            aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuAberto}
          >
            {menuAberto ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>

        {menuAberto && (
          <div className="lp-mobile-menu">
            <nav className="lp-mobile-nav" aria-label="Menu mobile">
              <a href="#sobre" className="lp-mobile-link" onClick={fecharMenu}>
                Sobre
                <ChevronRight size={15} />
              </a>
              <a href="#projetos" className="lp-mobile-link" onClick={fecharMenu}>
                Projetos
                <ChevronRight size={15} />
              </a>
              <a href="#modalidades" className="lp-mobile-link" onClick={fecharMenu}>
                Modalidades
                <ChevronRight size={15} />
              </a>
              <a href="#como-funciona" className="lp-mobile-link" onClick={fecharMenu}>
                Como funciona
                <ChevronRight size={15} />
              </a>
              <a href="#locais" className="lp-mobile-link" onClick={fecharMenu}>
                Atendimento
                <ChevronRight size={15} />
              </a>
              <Link
                href="/agendamento"
                className="lp-btn lp-btn-primary lp-mobile-cta"
                onClick={fecharMenu}
              >
                <Calendar size={16} />
                Agendar horário
              </Link>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* Hero */}
        <section id="inicio" className="lp-hero">
          <div className="lp-container lp-hero-grid">
            <div className="lp-hero-copy animate-edi-up">
              <span className="lp-eyebrow">
                <span className="lp-eyebrow-dot" />
                {PROFISSIONAL.titulo}
              </span>

              <h1 className="lp-hero-title">
                Treino, defesa pessoal e{' '}
                <span className="lp-hero-accent">performance real</span> no seu ritmo.
              </h1>

              <p className="lp-hero-subtitle">
                Acompanhamento direto com {PROFISSIONAL.nome} em Boxe, KAPAP Defesa Pessoal,
                Consultoria Online ou Presencial e Massoterapia. Escolha a modalidade e
                solicite seu horário online em poucos instantes.
              </p>

              <div className="lp-hero-actions">
                <Link href="/agendamento" className="lp-btn lp-btn-primary lp-btn-lg">
                  <Calendar size={17} />
                  Ir para o Agendamento
                  <ArrowRight size={16} />
                </Link>
                <a href="#modalidades" className="lp-btn lp-btn-secondary lp-btn-lg">
                  Ver modalidades
                </a>
              </div>

              <div className="lp-hero-meta">
                <a
                  href={PROFISSIONAL.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lp-ig-pill"
                >
                  <InstagramIcon className="text-cyan-400" />
                  {PROFISSIONAL.instagramHandle}
                </a>
                <span className="lp-meta-note">
                  Sessões de 60 min • Aprovação manual na agenda
                </span>
              </div>
            </div>

            <div className="lp-hero-visual animate-edi-pop">
              <div
                className="lp-emblem-card"
                onMouseEnter={() => setPausarSlide(true)}
                onMouseLeave={() => setPausarSlide(false)}
              >
                <div className="lp-logo-stage">
                  <div className="lp-logo-glow" />
                  <img
                    src={PROFISSIONAL.logoPath}
                    alt="Logo EDI"
                    className="lp-logo-ring"
                  />
                </div>

                <div
                  className="lp-emblem-slider"
                  aria-label="Apresentação das modalidades"
                >
                  <div
                    className={`lp-emblem-track ${semTransicao ? 'lp-emblem-track--no-transition' : ''}`}
                    style={{ transform: `translate3d(-${safeSlideIndex * 100}%, 0, 0)` }}
                    onTransitionEnd={handleSlideTransitionEnd}
                  >
                    {SLIDES_LOOP.map((slide, idx) => (
                      <div
                        key={`${slide.id}-${idx}`}
                        className="lp-emblem-slide"
                        aria-hidden={idx !== safeSlideIndex}
                      >
                        <div className="lp-gloves-stage">
                          <div className="lp-gloves-glow" aria-hidden="true" />
                          <img
                            src={slide.imagem}
                            alt={slide.alt}
                            className="lp-gloves-img"
                            loading="eager"
                            decoding="sync"
                          />
                        </div>

                        <p
                          className={`lp-gloves-neon-text ${
                            slide.compact ? 'lp-gloves-neon-text--compact' : ''
                          }`}
                        >
                          {slide.frase}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lp-emblem-dots" role="tablist" aria-label="Selecionar destaque">
                  {SLIDES_EMBLEMA.map((slide, idx) => {
                    const ativo = slideIndex % SLIDES_EMBLEMA.length === idx;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={ativo}
                        aria-label={`Ver ${slide.id}`}
                        className={`lp-emblem-dot ${ativo ? 'lp-emblem-dot--active' : ''}`}
                        onClick={() => irParaSlide(idx)}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Sobre — Quem sou eu, Missão, Experiência e Formação */}
        <section id="sobre" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-header lp-reveal">
              <span className="lp-section-kicker">Sobre</span>
              <h2 className="lp-section-title">Conheça o Edi Lucas</h2>
              <p className="lp-section-desc">
                Trajetória, missão, experiência prática e formação acadêmica voltadas
                para performance, estética, artes marciais e bem-estar.
              </p>
            </div>

            <div className="lp-about-stats lp-reveal">
              {DESTAQUES_SOBRE.map((item) => (
                <div key={item.label} className="lp-about-stat">
                  <span className="lp-about-stat-value">{item.valor}</span>
                  <span className="lp-about-stat-label">{item.label}</span>
                </div>
              ))}
            </div>

            <div className="lp-about-grid">
              <article className="lp-about-card lp-reveal">
                <div className="lp-about-head">
                  <span className="lp-about-icon">
                    <UserCheck size={20} />
                  </span>
                  <h3 className="lp-about-title">Quem sou eu?</h3>
                </div>
                <p className="lp-about-text">
                  Bora atletaaa, pode me chamar de Edi! Sou formado em Educação Física,
                  ex-atleta de Boxe e apaixonado pela minha área de atuação! Atividade
                  física é qualidade de vida, autoestima, bem-estar e lazer!
                </p>
                <p className="lp-about-text">
                  Mas o treinamento físico... aí sim é a minha área: estética, performance
                  e alto rendimento! Tem como não gostar? Bota a cara e vamos simbora
                  que esse é o ano!
                </p>
              </article>

              <article className="lp-about-card lp-reveal">
                <div className="lp-about-head">
                  <span className="lp-about-icon">
                    <Target size={20} />
                  </span>
                  <h3 className="lp-about-title">Minha missão</h3>
                </div>
                <p className="lp-about-text">
                  Minha missão é capacitar você a alcançar a melhor versão de si mesmo
                  por meio de treinamento físico personalizado!
                </p>
                <p className="lp-about-text">
                  Estou aqui para lhe auxiliar com tudo o que você precisar — é só me
                  falar que vamos conseguir concluir todos os teus objetivos, sejam eles
                  estéticos ou por bem-estar físico e psicológico!
                </p>
              </article>

              <article className="lp-about-card lp-reveal">
                <div className="lp-about-head">
                  <span className="lp-about-icon">
                    <Award size={20} />
                  </span>
                  <h3 className="lp-about-title">Experiência Profissional</h3>
                </div>
                <p className="lp-about-text">
                  <strong>+9 anos atuando na área</strong>, principalmente com
                  performance, estética e artes marciais. Já trabalhei com{' '}
                  <strong>mais de 800 clientes</strong> em diversas áreas:
                </p>
                <div className="lp-about-chips">
                  {AREAS_EXPERIENCIA.map((area) => (
                    <span key={area} className="lp-about-chip">
                      {area}
                    </span>
                  ))}
                </div>
                <div className="lp-about-callout">
                  Especializado em emagrecimento, em métodos de treinamento para atletas
                  e na preparação técnica e tática para atletas de Boxe.
                </div>
              </article>

              <article className="lp-about-card lp-reveal">
                <div className="lp-about-head">
                  <span className="lp-about-icon">
                    <GraduationCap size={20} />
                  </span>
                  <h3 className="lp-about-title">Formação Acadêmica</h3>
                </div>

                <div className="lp-about-degree">
                  <span className="lp-about-degree-kicker">Graduação</span>
                  <span className="lp-about-degree-name">
                    Bacharelado em Educação Física pela Universidade Unibra IBGM
                  </span>
                </div>

                <p className="lp-about-text">
                  <strong>+40 certificados de especialização</strong> nas áreas da
                  Educação Física, nutrição, suplementação, bioativos, recursos
                  ergogênicos, fármacos, esteroides androgênicos anabolizantes e muitos
                  outros.
                </p>

                <ul className="lp-about-list">
                  {CERTIFICADOS_EXEMPLOS.map((cert) => (
                    <li key={cert} className="lp-about-list-item">
                      <CheckCircle2 size={14} className="lp-about-list-icon" />
                      <span>{cert}</span>
                    </li>
                  ))}
                </ul>

                <p className="lp-about-footnote">Entre vários outros!</p>
              </article>
            </div>
          </div>
        </section>

        {/* Projetos em destaque */}
        <section id="projetos" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-header lp-reveal">
              <span className="lp-section-kicker">Projetos na prática</span>
              <h2 className="lp-section-title">Aulas e projetos realizados</h2>
              <p className="lp-section-desc">
                Confira registros reais dos treinos e projetos. Ambos estão disponíveis
                para acompanhar no Instagram{' '}
                <a
                  href={PROFISSIONAL.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lp-nav-link"
                  style={{ color: 'var(--lp-cyan-soft)', fontWeight: 600 }}
                >
                  {PROFISSIONAL.instagramHandle}
                </a>
                .
              </p>
            </div>

            <div className="lp-projects-grid">
              {PROJETOS.map((projeto) => (
                <article key={projeto.id} className="lp-project-card lp-reveal">
                  <button
                    type="button"
                    className="lp-project-media"
                    onClick={() => setImagemAmpliada(projeto)}
                    aria-label={`Ampliar foto do projeto ${projeto.titulo}`}
                  >
                    <img
                      src={projeto.imagem}
                      alt={projeto.alt}
                      className="lp-project-img"
                      style={{ objectPosition: projeto.objectPosition }}
                    />
                    <span className="lp-project-scrim" aria-hidden="true" />
                    <span className="lp-project-tag">{projeto.tag}</span>
                    <span className="lp-project-zoom-hint">
                      <Maximize2 size={12} />
                      Ampliar
                    </span>
                  </button>

                  <div className="lp-project-body">
                    <div>
                      <h3 className="lp-project-title">{projeto.titulo}</h3>
                      <p className="lp-project-desc">{projeto.descricao}</p>
                    </div>

                    <div className="lp-project-actions">
                      <a
                        href={projeto.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="lp-btn lp-btn-secondary lp-btn-sm"
                      >
                        <InstagramIcon />
                        Ver no Instagram
                        <ExternalLink size={13} />
                      </a>
                      <Link
                        href={`/agendamento?servico=${encodeURIComponent(projeto.servicoAgendamento)}`}
                        className="lp-btn lp-btn-primary lp-btn-sm"
                      >
                        {projeto.acaoAgendamento}
                        <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Galeria na prática (Carrossel 16:9 + Vídeo vertical 9:16) */}
        <GaleriaMidia />

        {/* Modalidades com filtro interativo */}
        <section id="modalidades" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-header lp-reveal">
              <span className="lp-section-kicker">Modalidades</span>
              <h2 className="lp-section-title">Escolha como você quer treinar</h2>
              <p className="lp-section-desc">
                Filtre abaixo para conferir as opções disponíveis de cada serviço e vá
                direto para o agendamento com a modalidade selecionada.
              </p>
            </div>

            <div className="lp-tabs lp-reveal" role="tablist" aria-label="Filtrar modalidades">
              {['Todas', ...SERVICOS.map((s) => s.id)].map((opcao) => {
                const ativa = filtroModalidade === opcao;
                return (
                  <button
                    key={opcao}
                    type="button"
                    role="tab"
                    aria-selected={ativa}
                    className={`lp-tab ${ativa ? 'lp-tab-active' : ''}`}
                    onClick={() => setFiltroModalidade(opcao)}
                  >
                    {opcao}
                  </button>
                );
              })}
            </div>

            <div className="lp-services-grid">
              {modalidadesVisiveis.map((servico) => {
                const meta = DETALHES_MODALIDADE[servico.id] || {
                  categoria: 'Atendimento',
                  descricao: 'Atendimento personalizado mediante agendamento.',
                  icon: Sparkles,
                };
                const Icone = meta.icon;

                return (
                  <article key={servico.id} className="lp-service-card">
                    <div>
                      <div className="lp-service-top">
                        <div className="lp-service-title-wrap">
                          <span className="lp-service-icon">
                            <Icone size={21} />
                          </span>
                          <div>
                            <h3 className="lp-service-name">{servico.label}</h3>
                            <p className="lp-service-category">{meta.categoria}</p>
                          </div>
                        </div>
                        <span className="lp-duration-badge">
                          <Clock size={12} />
                          {servico.duracaoMinutos} min
                        </span>
                      </div>

                      <p className="lp-service-desc">{meta.descricao}</p>

                      <div className="lp-options-panel">
                        <p className="lp-options-label">
                          Opções disponíveis para {servico.label}:
                        </p>
                        <div className="lp-options-list">
                          {servico.opcoes.map((op) => (
                            <div key={op.label} className="lp-option-chip">
                              <div className="lp-option-name">{op.label}</div>
                              {op.detalhe && (
                                <div className="lp-option-detail">{op.detalhe}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="lp-service-footer">
                      <Link
                        href={`/agendamento?servico=${encodeURIComponent(servico.id)}`}
                        className="lp-btn lp-btn-primary lp-service-cta"
                      >
                        Agendar {servico.label}
                        <ArrowRight size={15} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Como Funciona */}
        <section id="como-funciona" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-header lp-reveal">
              <span className="lp-section-kicker">Agendamento simples</span>
              <h2 className="lp-section-title">Como reservar seu horário</h2>
              <p className="lp-section-desc">
                Sem burocracia: solicite em três passos rápidos diretamente pela página
                de agendamento.
              </p>
            </div>

            <div className="lp-steps-grid">
              {ETAPAS.map((etapa) => (
                <article key={etapa.numero} className="lp-step-card lp-reveal">
                  <span className="lp-step-badge">Etapa {etapa.numero}</span>
                  <h3 className="lp-step-title">{etapa.titulo}</h3>
                  <p className="lp-step-text">{etapa.texto}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Locais e Formatos */}
        <section id="locais" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-header lp-reveal">
              <span className="lp-section-kicker">Locais e formatos</span>
              <h2 className="lp-section-title">Onde acontecem os atendimentos</h2>
              <p className="lp-section-desc">
                Confira as unidades e formatos disponíveis e reserve o que melhor se
                encaixa na sua rotina.
              </p>
            </div>

            <div className="lp-places-grid">
              {LOCAIS_ATENDIMENTO.map((local) => (
                <article key={local.nome} className="lp-place-card lp-reveal">
                  <div className="lp-place-head">
                    <h3 className="lp-place-name">{local.nome}</h3>
                    <span className="lp-place-tag">{local.tag}</span>
                  </div>
                  <p className="lp-place-desc">
                    {local.descricao}
                    {local.instagramUrl && local.instagramHandle && (
                      <>
                        <a
                          href={local.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="lp-place-link"
                        >
                          {local.instagramHandle}
                        </a>
                        .
                      </>
                    )}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Parceiros de peso */}
        <section id="parceiros" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-header lp-reveal">
              <span className="lp-section-kicker">Rede multidisciplinar</span>
              <h2 className="lp-section-title">Parceiros de peso</h2>
              <p className="lp-section-desc">
                Profissionais e unidades parceiras que fortalecem a sua evolução dentro e
                fora dos treinos.
              </p>
            </div>

            <div className="lp-partners-grid">
              {PARCEIROS.map((parceiro) => (
                <article key={parceiro.id} className="lp-partner-card lp-reveal">
                  <div className="lp-partner-logo-box">
                    <img
                      src={parceiro.logo}
                      alt={parceiro.alt}
                      className="lp-partner-logo"
                    />
                  </div>
                  <div className="lp-partner-body">
                    <div className="lp-place-head">
                      <h3 className="lp-place-name">{parceiro.nome}</h3>
                      <span className="lp-place-tag">{parceiro.area}</span>
                    </div>
                    <p className="lp-place-desc">{parceiro.descricao}</p>
                    {parceiro.href && parceiro.cta && (
                      <Link href={parceiro.href} className="lp-partner-link">
                        {parceiro.cta}
                        <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Final */}
        <section className="lp-cta-section">
          <div className="lp-container">
            <div className="lp-cta-card lp-reveal">
              <h2 className="lp-cta-title">Pronto para dar o próximo passo?</h2>
              <p className="lp-cta-desc">
                Acesse a página de agendamento, escolha o melhor dia e horário disponível
                e envie sua solicitação. A confirmação é feita manualmente direto na agenda.
              </p>
              <div className="lp-cta-actions">
                <Link href="/agendamento" className="lp-btn lp-btn-primary lp-btn-lg">
                  <Calendar size={17} />
                  Solicitar agendamento agora
                </Link>
                <a
                  href={PROFISSIONAL.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lp-btn lp-btn-secondary lp-btn-lg"
                >
                  <InstagramIcon />
                  Seguir {PROFISSIONAL.instagramHandle}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Rodapé */}
      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <div className="lp-footer-brand">
            <img
              src={PROFISSIONAL.logoPath}
              alt="Logo EDI"
              className="lp-footer-logo"
            />
            <span className="lp-footer-copy">
              {PROFISSIONAL.nome} • {PROFISSIONAL.titulo}
            </span>
          </div>

          <div className="lp-footer-links">
            <a href="#projetos" className="lp-footer-link">
              Projetos
            </a>
            <a href="#galeria" className="lp-footer-link">
              Galeria
            </a>
            <a href="#modalidades" className="lp-footer-link">
              Modalidades
            </a>
            <a href="#como-funciona" className="lp-footer-link">
              Como funciona
            </a>
            <a href="#parceiros" className="lp-footer-link">
              Parceiros
            </a>
            <Link href="/agendamento" className="lp-footer-link">
              Agendamento
            </Link>
            <a
              href={PROFISSIONAL.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="lp-footer-link"
            >
              Instagram
            </a>
          </div>
        </div>
      </footer>

      {imagemAmpliada && (
        <div
          className="lp-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={imagemAmpliada.titulo}
          onClick={() => setImagemAmpliada(null)}
        >
          <div
            className="lp-lightbox-content"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="lp-lightbox-close"
              onClick={() => setImagemAmpliada(null)}
              aria-label="Fechar imagem ampliada"
            >
              <X size={18} />
            </button>
            <img
              src={imagemAmpliada.imagem}
              alt={imagemAmpliada.alt}
              className="lp-lightbox-img"
            />
            <div className="lp-lightbox-caption">
              <div>
                <h3 className="lp-lightbox-title">{imagemAmpliada.titulo}</h3>
                <p className="lp-lightbox-sub">
                  Disponível no Instagram {PROFISSIONAL.instagramHandle}
                </p>
              </div>
              <a
                href={imagemAmpliada.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="lp-btn lp-btn-primary lp-btn-sm"
              >
                <InstagramIcon />
                Abrir Instagram
                <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
