import React, { useState } from 'react';
import { BookOpen, ChevronDown, Command, Download, Hand, MousePointer2 } from 'lucide-react';

interface DocsAppProps {
  onOpenTouchpad: () => void;
  onOpenTerminal: () => void;
}

interface ManualTopic {
  id: string;
  title: string;
  summary: string;
  items: Array<{ label: string; detail: string }>;
}

const MANUAL_TOPICS: ManualTopic[] = [
  {
    id: 'setup',
    title: '01. 설치 및 시작',
    summary: '무루팅 Termux, PC ADB 전자동 설치, .img 빌더',
    items: [
      { label: '무루팅 Termux 설치', detail: '설치 파일 앱에서 .run.sh를 받아 bash로 실행 후 start-linos 입력' },
      { label: 'ADB 전자동 설치', detail: 'USB 디버깅 연결 후 Windows(.bat) / Mac·Linux(.sh) 실행' },
      { label: 'Phantom Process 해제', detail: 'Android 12+ 백그라운드 종료 방지를 자동 적용' },
    ],
  },
  {
    id: 'ui',
    title: '02. 홈 화면 · 아이콘 · 제스처',
    summary: '4×6 자동 페이지, 아이콘 팩 4종, 터치패드',
    items: [
      { label: '4×6 자동 페이지', detail: '페이지당 24개 아이콘 배치, 초과 시 새 페이지 자동 생성' },
      { label: '아이콘 팩 & 모양', detail: '설정 앱에서 4가지 팩과 4가지 모양 즉시 적용' },
      { label: '제스처 내비게이션', detail: '하단 바 위로 스와이프(홈), 좌우 스와이프(최근 앱 전환)' },
    ],
  },
  {
    id: 'apps',
    title: '03. 앱 · Firefox · Wine · APK',
    summary: '소프트웨어 관리자, Google Play, Windows 호환',
    items: [
      { label: 'Firefox 기본 제공', detail: '홈/독 브라우저 + Android APK(org.mozilla.firefox) 포함' },
      { label: 'Wine + Box64', detail: 'linos-wine-run <파일.exe> 명령으로 Windows 앱 실행' },
      { label: 'APK · Play 스토어', detail: 'Android 브리지 및 Waydroid GAPPS(setup-waydroid-playstore)' },
    ],
  },
  {
    id: 'ai',
    title: '04. AI · 통합 VRAM 60GB · HF',
    summary: 'Qwen3 abliterated 자동 받기, 로컬 AI UI',
    items: [
      { label: '통합 VRAM 최대 60GB', detail: '물리 RAM + ZRAM(zstd) + UFS 스왑/mmap (linos-vram-pool 60)' },
      { label: 'Hugging Face 검색', detail: '로컬 AI 앱 모델 받기 탭에서 실시간 GGUF 조회 및 다운로드' },
      { label: '로컬 AI 채팅 UI', detail: 'llama-server(:8080) 또는 Ollama(:11434) 실제 서버 연결' },
    ],
  },
  {
    id: 'cli',
    title: '05. CLI 에이전트 & 터미널',
    summary: 'Antigravity(agy), Gemini/Claude/Codex/Ollama CLI',
    items: [
      { label: 'Antigravity CLI', detail: '로컬 AI → CLI 설치 또는 linos-cli-install antigravity' },
      { label: '기타 코딩 CLI', detail: 'Gemini CLI, Claude Code, Codex, OpenCode, Aider, HF CLI 지원' },
    ],
  },
  {
    id: 'etc',
    title: '06. VM 체험 · 문제 해결 · 기타',
    summary: 'ARM64 스냅샷, 소리/화면 오류, 초기화',
    items: [
      { label: 'VM 미리보기', detail: 'vCPU 및 통합 VRAM(최대 60G) 지정 부팅 체험 & 스냅샷 저장' },
      { label: '전체 초기화', detail: '설정 앱 하단 초기화 버튼으로 아이콘·모델·VRAM 설정 복원' },
    ],
  },
];

export const DocsApp: React.FC<DocsAppProps> = ({ onOpenTouchpad, onOpenTerminal }) => {
  const [openTopicId, setOpenTopicId] = useState<string>('setup');

  return (
    <div className="os-scroll h-full overflow-y-auto bg-stone-50 px-4 py-3 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            <BookOpen className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold">사용 설명서 &amp; 가이드</h2>
            <p className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
              주제를 눌러 세부 항목을 펼치세요
            </p>
          </div>
        </div>
        <a
          href="/manual.html"
          download="LinOS-Mobile-Manual.html"
          className="min-h-[34px] shrink-0 inline-flex items-center gap-1 rounded-xl bg-blue-600 px-2.5 text-[11px] font-medium text-white whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>HTML 저장</span>
        </a>
      </div>

      {/* Expandable Topic Accordions */}
      <div className="mb-3 space-y-2">
        {MANUAL_TOPICS.map((topic) => {
          const isOpen = openTopicId === topic.id;
          return (
            <div
              key={topic.id}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900"
            >
              <button
                type="button"
                onClick={() => setOpenTopicId(isOpen ? '' : topic.id)}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{topic.title}</div>
                  <div className="truncate text-[10.5px] text-slate-500 dark:text-zinc-400">
                    {topic.summary}
                  </div>
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                    isOpen ? 'rotate-180 text-blue-600' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="divide-y divide-slate-100 border-t border-slate-100 px-3.5 py-1.5 dark:divide-zinc-800 dark:border-zinc-800">
                  {topic.items.map((item) => (
                    <div key={item.label} className="py-2 text-[11px]">
                      <div className="font-semibold text-slate-900 dark:text-zinc-100">
                        {item.label}
                      </div>
                      <div className="mt-0.5 leading-relaxed text-slate-600 dark:text-zinc-400">
                        {item.detail}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
          <Hand className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          <span>바로 실행 도구</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenTouchpad}
            className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-xl bg-blue-600 px-3 text-xs font-medium text-white"
          >
            <MousePointer2 className="h-3.5 w-3.5" />
            <span>터치패드 열기</span>
          </button>
          <button
            type="button"
            onClick={onOpenTerminal}
            className="min-h-[40px] inline-flex items-center justify-center gap-1 rounded-xl bg-slate-100 px-3 text-xs font-medium text-slate-800 dark:bg-zinc-800 dark:text-zinc-100"
          >
            <Command className="h-3.5 w-3.5" />
            <span>터미널 열기</span>
          </button>
        </div>
      </div>
    </div>
  );
};
