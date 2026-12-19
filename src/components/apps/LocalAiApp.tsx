import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageSquareCode,
  RefreshCw,
  Search,
  Send,
  Terminal,
  Trash2,
} from 'lucide-react';
import { InstalledShortcut, LocalLlmModel, SystemState } from '../../types/os';

interface LocalAiAppProps {
  systemState: SystemState;
  onRunInTerminal: (cmd: string) => void;
  onAddShortcut?: (shortcut: InstalledShortcut) => void;
  onRemoveShortcut?: (id: string) => void;
}

interface HfModelItem {
  id: string;
  downloads?: number;
  likes?: number;
  lastModified?: string;
  tags?: string[];
}

interface HfFileEntry {
  path: string;
  size?: number;
  lfs?: { size?: number };
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
}

interface CliToolSpec {
  id: string;
  name: string;
  binary: string;
  category: string;
  summary: string;
  installCmd: string;
  accentColor: string;
}

const LLM_STORAGE_KEY = 'linos_local_llms_v1';
const CLI_STORAGE_KEY = 'linos_installed_clis_v1';

const DEFAULT_LLMS: LocalLlmModel[] = [
  {
    id: 'starter-qwen3-8b-abliterated',
    repoId: 'mlabonne/Qwen3-8B-abliterated-GGUF',
    filename: 'Qwen3-8B-abliterated-Q4_K_M.gguf',
    displayName: 'Qwen3-8B-abliterated',
    sizeGb: 5.0,
    quant: 'Q4_K_M',
    downloadUrl:
      'https://huggingface.co/mlabonne/Qwen3-8B-abliterated-GGUF/resolve/main/Qwen3-8B-abliterated-Q4_K_M.gguf',
    addedAt: '기본 등록',
  },
];

const HF_PRESET_QUERIES = [
  { label: 'Qwen3 Abliterated', query: 'qwen3 abliterated' },
  { label: 'Qwen3 Uncensored', query: 'qwen3 uncensored' },
  { label: 'Qwen3 GGUF', query: 'qwen3 gguf' },
  { label: 'DeepSeek R1', query: 'deepseek r1 gguf' },
  { label: 'Llama 3.3', query: 'llama 3.3 gguf' },
  { label: 'Gemma 3', query: 'gemma 3 gguf' },
];

const CLI_TOOLS: CliToolSpec[] = [
  {
    id: 'antigravity',
    name: 'Antigravity CLI',
    binary: 'agy',
    category: 'AI 에이전트',
    summary: '터미널 기반 코딩·자동화 에이전트 CLI (안드로이드 ARM64 Node/Linux 환경)',
    installCmd: 'linos-cli-install antigravity',
    accentColor: '#2563eb',
  },
  {
    id: 'gemini-cli',
    name: 'Gemini CLI',
    binary: 'gemini',
    category: 'AI 에이전트',
    summary: '오픈소스 터미널 AI 에이전트 (@google/gemini-cli)',
    installCmd: 'npm install -g @google/gemini-cli',
    accentColor: '#0284c7',
  },
  {
    id: 'claude-code',
    name: 'Claude Code CLI',
    binary: 'claude',
    category: 'AI 에이전트',
    summary: '코드베이스 편집·실행 터미널 에이전트 (@anthropic-ai/claude-code)',
    installCmd: 'npm install -g @anthropic-ai/claude-code',
    accentColor: '#c2410c',
  },
  {
    id: 'codex',
    name: 'Codex CLI',
    binary: 'codex',
    category: 'AI 에이전트',
    summary: '경량 오픈소스 터미널 코딩 CLI (@openai/codex)',
    installCmd: 'npm install -g @openai/codex',
    accentColor: '#18181b',
  },
  {
    id: 'opencode',
    name: 'OpenCode CLI',
    binary: 'opencode',
    category: 'AI 에이전트',
    summary: '로컬 Ollama/llama.cpp 연동 가능한 오픈소스 터미널 코딩 CLI',
    installCmd: 'npm install -g opencode-ai',
    accentColor: '#4f46e5',
  },
  {
    id: 'aider',
    name: 'Aider',
    binary: 'aider',
    category: 'AI 에이전트',
    summary: 'Git 연동형 로컬/원격 LLM 페어 프로그래밍 CLI',
    installCmd: 'pipx install aider-chat',
    accentColor: '#059669',
  },
  {
    id: 'hf-cli',
    name: 'Hugging Face CLI',
    binary: 'huggingface-cli',
    category: '모델 도구',
    summary: 'HF 저장소 검색·이어받기·GGUF 자동 다운로드 CLI',
    installCmd: 'pip install -U "huggingface_hub[cli]"',
    accentColor: '#ca8a04',
  },
  {
    id: 'ollama',
    name: 'Ollama',
    binary: 'ollama',
    category: '로컬 런타임',
    summary: 'ARM64 리눅스 로컬 LLM 서버 및 모델 매니저',
    installCmd: 'curl -fsSL https://ollama.com/install.sh | sh',
    accentColor: '#334155',
  },
];

function detectQuant(filename: string): string {
  const match = filename.match(/(IQ\d_[A-Z0-9_]+|Q\d_[A-Z0-9_]+|Q\d_0|F16|BF16|FP16)/i);
  return match ? match[1].toUpperCase() : 'GGUF';
}

function formatNumber(n?: number): string {
  if (!n) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export const LocalAiApp: React.FC<LocalAiAppProps> = ({
  systemState,
  onRunInTerminal,
  onAddShortcut,
  onRemoveShortcut,
}) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'hf' | 'cli'>('chat');
  const [models, setModels] = useState<LocalLlmModel[]>(() => {
    try {
      const raw = localStorage.getItem(LLM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalLlmModel[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_LLMS;
  });
  const [selectedModelId, setSelectedModelId] = useState<string>(() => models[0]?.id || '');

  // Chat UI state (connects to real local llama-server or Ollama endpoint)
  const [backendType, setBackendType] = useState<'llama' | 'ollama'>('llama');
  const [endpointUrl, setEndpointUrl] = useState('http://127.0.0.1:8080/v1/chat/completions');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Hugging Face live search state
  const [hfQuery, setHfQuery] = useState('qwen3 abliterated');
  const [hfResults, setHfResults] = useState<HfModelItem[]>([]);
  const [hfLoading, setHfLoading] = useState(false);
  const [hfError, setHfError] = useState<string | null>(null);
  const [expandedRepo, setExpandedRepo] = useState<string | null>(null);
  const [repoFiles, setRepoFiles] = useState<Record<string, HfFileEntry[]>>({});
  const [filesLoadingRepo, setFilesLoadingRepo] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // CLI installer state
  const [installedClis, setInstalledClis] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CLI_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as string[];
    } catch {
      // ignore
    }
    return ['hf-cli'];
  });

  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LLM_STORAGE_KEY, JSON.stringify(models));
    } catch {
      // ignore
    }
  }, [models]);

  useEffect(() => {
    try {
      localStorage.setItem(CLI_STORAGE_KEY, JSON.stringify(installedClis));
    } catch {
      // ignore
    }
  }, [installedClis]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, chatError]);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) || models[0] || null,
    [models, selectedModelId],
  );

  const unifiedVramGb = systemState.unifiedVramGb ?? 16;

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice(null), 2600);
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleBackendSwitch = (next: 'llama' | 'ollama') => {
    setBackendType(next);
    setChatError(null);
    setEndpointUrl(
      next === 'llama'
        ? 'http://127.0.0.1:8080/v1/chat/completions'
        : 'http://127.0.0.1:11434/api/chat',
    );
  };

  const searchHuggingFace = useCallback(async (queryText: string) => {
    const q = queryText.trim();
    if (!q) return;
    setHfLoading(true);
    setHfError(null);
    try {
      const url = `https://huggingface.co/api/models?search=${encodeURIComponent(q)}&filter=gguf&sort=downloads&direction=-1&limit=12`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as HfModelItem[];
      setHfResults(Array.isArray(data) ? data : []);
      if (!Array.isArray(data) || data.length === 0) {
        setHfError('검색된 GGUF 저장소가 없습니다. 다른 키워드(예: qwen3 gguf)로 검색해 보세요.');
      }
    } catch {
      setHfError(
        'Hugging Face API에 직접 연결하지 못했습니다. 네트워크 상태를 확인하거나 터미널에서 linos-hf-pull 명령을 사용하세요.',
      );
      setHfResults([]);
    } finally {
      setHfLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'hf' && hfResults.length === 0 && !hfLoading) {
      void searchHuggingFace(hfQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const toggleInspectRepo = async (repoId: string) => {
    if (expandedRepo === repoId) {
      setExpandedRepo(null);
      return;
    }
    setExpandedRepo(repoId);
    if (repoFiles[repoId]) return;

    setFilesLoadingRepo(repoId);
    try {
      const res = await fetch(`https://huggingface.co/api/models/${repoId}/tree/main`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const entries = (await res.json()) as HfFileEntry[];
      const ggufs = (Array.isArray(entries) ? entries : []).filter((f) =>
        f.path.toLowerCase().endsWith('.gguf'),
      );
      setRepoFiles((prev) => ({ ...prev, [repoId]: ggufs }));
    } catch {
      setRepoFiles((prev) => ({ ...prev, [repoId]: [] }));
    } finally {
      setFilesLoadingRepo(null);
    }
  };

  const handleRegisterModel = (repoId: string, file: HfFileEntry, runPull: boolean) => {
    const rawBytes = file.lfs?.size ?? file.size ?? 0;
    const sizeGb = rawBytes > 0 ? Math.max(0.1, Number((rawBytes / 1024 ** 3).toFixed(1))) : 4.8;
    const filename = file.path.split('/').pop() || file.path;
    const downloadUrl = `https://huggingface.co/${repoId}/resolve/main/${file.path}`;
    const id = `${repoId}/${filename}`;

    const entry: LocalLlmModel = {
      id,
      repoId,
      filename,
      displayName: filename.replace(/\.gguf$/i, ''),
      sizeGb,
      quant: detectQuant(filename),
      downloadUrl,
      addedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    };

    setModels((prev) => [entry, ...prev.filter((m) => m.id !== id)]);
    setSelectedModelId(id);
    flashNotice(`로컬 AI 목록에 등록됨: ${filename}`);

    if (runPull) {
      onRunInTerminal(`linos-hf-pull ${repoId} ${file.path}`);
    }
  };

  const handleRemoveModel = (id: string) => {
    setModels((prev) => {
      const next = prev.filter((m) => m.id !== id);
      if (selectedModelId === id) setSelectedModelId(next[0]?.id || '');
      return next;
    });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = chatInput.trim();
    if (!prompt || isSending || !selectedModel) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: prompt };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatError(null);
    setIsSending(true);

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 8000);

      const payload =
        backendType === 'llama'
          ? {
              model: selectedModel.filename,
              messages: nextHistory.map((m) => ({ role: m.role, content: m.text })),
              temperature: 0.7,
            }
          : {
              model: selectedModel.displayName,
              messages: nextHistory.map((m) => ({ role: m.role, content: m.text })),
              stream: false,
            };

      const res = await fetch(endpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const reply =
        backendType === 'llama'
          ? data?.choices?.[0]?.message?.content
          : data?.message?.content;

      if (!reply) throw new Error('응답 본문이 비어 있습니다.');

      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: String(reply) },
      ]);
    } catch {
      setChatError(
        `로컬 AI 서버(${endpointUrl})에 연결할 수 없습니다. 휴대폰 Termux/리눅스에서 llama-server 또는 Ollama를 먼저 실행하세요.`,
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleToggleCli = (cli: CliToolSpec) => {
    const installed = installedClis.includes(cli.id);
    if (installed) {
      setInstalledClis((prev) => prev.filter((id) => id !== cli.id));
      onRemoveShortcut?.(`cli-${cli.id}`);
      flashNotice(`${cli.name} 제거됨`);
    } else {
      setInstalledClis((prev) => [...prev, cli.id]);
      onAddShortcut?.({
        id: `cli-${cli.id}`,
        name: cli.name.replace(/\s*CLI$/i, '').slice(0, 12),
        kind: 'cli',
        accentColor: cli.accentColor,
        command: cli.binary,
        subtitle: `${cli.category} · ${cli.binary}`,
      });
      onRunInTerminal(`linos-cli-install ${cli.id}`);
    }
  };

  const serveCommand = selectedModel
    ? `llama-server -m ~/models/${selectedModel.filename} --port 8080 -c 4096 --mmap -ngl 99`
    : 'linos-ai-serve';

  return (
    <div className="flex h-full flex-col bg-stone-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Header */}
      <div className="border-b border-slate-200/80 px-4 pt-3 pb-2.5 dark:border-zinc-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <MessageSquareCode className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold">로컬 AI · HF 허브 · CLI</h2>
              <p className="truncate text-[10.5px] text-slate-500 dark:text-zinc-400 tabular-nums">
                통합 VRAM {unifiedVramGb}GB · 등록 모델 {models.length}개
              </p>
            </div>
          </div>
        </div>

        {/* 3-Tab Segmented Switcher */}
        <div className="mt-2.5 flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-zinc-900">
          {(
            [
              { id: 'chat', label: 'AI 채팅' },
              { id: 'hf', label: '모델 받기 (HF)' },
              { id: 'cli', label: 'CLI 설치' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 rounded-lg py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {statusNotice && (
        <div className="mx-3 mt-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
          {statusNotice}
        </div>
      )}

      {/* TAB 1: DOWNLOADED LLM CHAT UI */}
      {activeTab === 'chat' && (
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Model & Local Server Selector */}
          <div className="space-y-2 border-b border-slate-200/70 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2">
              <select
                value={selectedModel?.id || ''}
                onChange={(e) => setSelectedModelId(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName} ({m.quant} · {m.sizeGb}GB)
                  </option>
                ))}
              </select>
              {selectedModel && models.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveModel(selectedModel.id)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  aria-label="선택 모델 제거"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {selectedModel && (
              <div className="flex items-center justify-between text-[10.5px] tabular-nums">
                <span className="truncate text-slate-500 dark:text-zinc-400">
                  VRAM 적합도: {selectedModel.sizeGb}G / {unifiedVramGb}G
                </span>
                <span
                  className={
                    selectedModel.sizeGb <= unifiedVramGb
                      ? 'font-medium text-emerald-700 dark:text-emerald-400 shrink-0'
                      : 'font-medium text-amber-700 dark:text-amber-400 shrink-0'
                  }
                >
                  {selectedModel.sizeGb <= unifiedVramGb ? '적재 가능' : 'VRAM 확장 필요'}
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => handleBackendSwitch('llama')}
                  className={`rounded-md px-2 py-1 text-[10px] font-medium whitespace-nowrap ${
                    backendType === 'llama'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                      : 'text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  llama-server
                </button>
                <button
                  type="button"
                  onClick={() => handleBackendSwitch('ollama')}
                  className={`rounded-md px-2 py-1 text-[10px] font-medium whitespace-nowrap ${
                    backendType === 'ollama'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-zinc-100'
                      : 'text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  Ollama
                </button>
              </div>
              <input
                type="text"
                value={endpointUrl}
                onChange={(e) => setEndpointUrl(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-stone-50 px-2 py-1 font-mono text-[10px] text-slate-700 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
                aria-label="로컬 LLM 엔드포인트"
              />
            </div>
          </div>

          {/* Chat Transcript */}
          <div ref={chatScrollRef} className="os-scroll flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3">
            {messages.length === 0 ? (
              <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="text-xs font-semibold">다운로드한 로컬 모델 전용 채팅 UI</div>
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
                  휴대폰 리눅스(Termux/Chroot)에서 아래 명령으로 로컬 추론 서버를 띄운 뒤 대화하세요. 가짜 응답 없이 실제 로컬 엔드포인트에만 요청합니다.
                </p>
                <div className="rounded-xl bg-zinc-950 p-2.5 font-mono text-[10px] text-emerald-300 break-all">
                  $ {serveCommand}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => copyText(serveCommand, 'serve-cmd')}
                    className="min-h-[36px] flex items-center justify-center gap-1 rounded-xl bg-slate-100 text-[11px] font-medium text-slate-800 dark:bg-zinc-800 dark:text-zinc-100"
                  >
                    {copiedId === 'serve-cmd' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedId === 'serve-cmd' ? '복사됨' : '실행 명령 복사'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('hf')}
                    className="min-h-[36px] flex items-center justify-center gap-1 rounded-xl bg-blue-600 text-[11px] font-medium text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>모델 받기 (HF)</span>
                  </button>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`max-w-[88%] rounded-2xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                    msg.role === 'user'
                      ? 'ml-auto bg-blue-600 text-white'
                      : 'mr-auto border border-slate-200 bg-white text-slate-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  {msg.text}
                </div>
              ))
            )}

            {chatError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                <div>{chatError}</div>
                <button
                  type="button"
                  onClick={() => onRunInTerminal(serveCommand)}
                  className="mt-1.5 inline-flex items-center gap-1 font-medium text-amber-950 underline dark:text-amber-100"
                >
                  <Terminal className="h-3 w-3" />
                  <span>터미널에서 서버 명령 열기</span>
                </button>
              </div>
            )}
          </div>

          {/* Prompt Composer */}
          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-1.5 border-t border-slate-200/80 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={selectedModel ? `${selectedModel.displayName}에 질문...` : '먼저 모델을 등록하세요'}
              disabled={!selectedModel || isSending}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-stone-50 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950"
            />
            <button
              type="submit"
              disabled={!selectedModel || !chatInput.trim() || isSending}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white disabled:opacity-45"
              aria-label="프롬프트 전송"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: HUGGING FACE LIVE GGUF SEARCH & AUTO-DOWNLOAD */}
      {activeTab === 'hf' && (
        <div className="os-scroll flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void searchHuggingFace(hfQuery);
            }}
            className="flex items-center gap-1.5"
          >
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={hfQuery}
                onChange={(e) => setHfQuery(e.target.value)}
                placeholder="Hugging Face GGUF 검색 (예: qwen3 abliterated)"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-8 text-xs focus:border-blue-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <button
              type="submit"
              disabled={hfLoading}
              className="min-h-[36px] shrink-0 rounded-xl bg-blue-600 px-3 text-xs font-medium text-white whitespace-nowrap"
            >
              {hfLoading ? '조회 중' : '검색'}
            </button>
          </form>

          {/* Preset Filter Buttons */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {HF_PRESET_QUERIES.map((preset) => (
              <button
                key={preset.query}
                type="button"
                onClick={() => {
                  setHfQuery(preset.query);
                  void searchHuggingFace(preset.query);
                }}
                className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 whitespace-nowrap"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {hfError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <div>{hfError}</div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void searchHuggingFace(hfQuery)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[10.5px] font-medium text-slate-800 border border-slate-200 dark:bg-zinc-900 dark:text-zinc-100 dark:border-zinc-700"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>다시 시도</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRunInTerminal(`linos-hf-pull mlabonne/Qwen3-8B-abliterated-GGUF`)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[10.5px] font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
                >
                  <Terminal className="h-3 w-3" />
                  <span>자동 다운로드 실행</span>
                </button>
              </div>
            </div>
          )}

          {hfLoading && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center text-xs text-slate-500 dark:border-zinc-800 dark:bg-zinc-900">
              Hugging Face 저장소를 검색하는 중...
            </div>
          )}

          {!hfLoading &&
            hfResults.map((repo) => {
              const isOpen = expandedRepo === repo.id;
              const files = repoFiles[repo.id] || [];
              const isFilesLoading = filesLoadingRepo === repo.id;
              return (
                <div
                  key={repo.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <button
                    type="button"
                    onClick={() => void toggleInspectRepo(repo.id)}
                    className="flex w-full items-start justify-between gap-2 text-left"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        {repo.id}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-zinc-400 tabular-nums">
                        다운로드 {formatNumber(repo.downloads)} · 좋아요 {formatNumber(repo.likes)}
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap">
                      {isOpen ? '접기' : 'GGUF 보기'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-zinc-800">
                      {isFilesLoading ? (
                        <div className="text-[11px] text-slate-500">파일 목록 불러오는 중...</div>
                      ) : files.length === 0 ? (
                        <div className="space-y-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
                          <div>루트 경로에서 .gguf 파일을 찾지 못했습니다.</div>
                          <button
                            type="button"
                            onClick={() => onRunInTerminal(`linos-hf-pull ${repo.id}`)}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[10.5px] font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
                          >
                            <Terminal className="h-3 w-3" />
                            <span>터미널에서 저장소 자동 받기</span>
                          </button>
                        </div>
                      ) : (
                        files.slice(0, 8).map((f) => {
                          const bytes = f.lfs?.size ?? f.size ?? 0;
                          const gbLabel =
                            bytes > 0 ? `${(bytes / 1024 ** 3).toFixed(1)} GB` : '크기 확인 중';
                          const directUrl = `https://huggingface.co/${repo.id}/resolve/main/${f.path}`;
                          return (
                            <div
                              key={f.path}
                              className="rounded-xl bg-stone-50 p-2 dark:bg-zinc-950"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate font-mono text-[10.5px] font-medium">
                                  {f.path}
                                </span>
                                <span className="shrink-0 font-mono text-[10px] text-slate-500 tabular-nums">
                                  {gbLabel}
                                </span>
                              </div>
                              <div className="mt-1.5 flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleRegisterModel(repo.id, f, true)}
                                  className="min-h-[30px] flex-1 rounded-lg bg-blue-600 px-2 text-[10.5px] font-medium text-white whitespace-nowrap"
                                >
                                  UI 등록 + 자동 받기
                                </button>
                                <a
                                  href={directUrl}
                                  download
                                  className="min-h-[30px] inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[10.5px] font-medium text-slate-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 whitespace-nowrap"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  <span>직접 받기</span>
                                </a>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}

      {/* TAB 3: ANTIGRAVITY & AI/DEV CLI INSTALLER */}
      {activeTab === 'cli' && (
        <div className="os-scroll flex-1 space-y-2 overflow-y-auto px-3 py-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3 text-[11px] leading-relaxed text-slate-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            설치 버튼을 누르면 홈 화면(4×6 자동 페이지)에 CLI 아이콘이 추가되고 터미널에서 설치 명령이 실행됩니다. 실제 Termux에서는 <code className="font-mono text-slate-900 dark:text-zinc-100">linos-cli-install &lt;이름&gt;</code>으로 설치합니다.
          </div>

          {CLI_TOOLS.map((cli) => {
            const isInstalled = installedClis.includes(cli.id);
            return (
              <div
                key={cli.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-[11px] font-bold text-white"
                      style={{ backgroundColor: cli.accentColor }}
                    >
                      {cli.binary.slice(0, 3)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold">{cli.name}</div>
                      <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                        {cli.category} · <span className="font-mono">{cli.binary}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-zinc-400">
                        {cli.summary}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleCli(cli)}
                    className={`min-h-[34px] flex-1 rounded-xl px-3 text-[11px] font-medium whitespace-nowrap ${
                      isInstalled
                        ? 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-200'
                        : 'bg-blue-600 text-white'
                    }`}
                  >
                    {isInstalled ? '설치됨 (제거)' : '설치 + 아이콘 추가'}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(cli.installCmd, cli.id)}
                    className="min-h-[34px] flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 whitespace-nowrap"
                  >
                    {copiedId === cli.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>명령</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
