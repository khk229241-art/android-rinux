import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, FileCode2, FileText, Folder, FolderPlus, HardDrive, Trash2 } from 'lucide-react';
import { cloneFs, formatTimeStamp, getNodeAtPath } from '../../data/initialFs';
import { VfsNode } from '../../types/os';

interface FilesAppProps {
  fsRoot: VfsNode;
  setFsRoot: React.Dispatch<React.SetStateAction<VfsNode>>;
  username: string;
  onOpenInEditor: (absPath: string) => void;
  onOpenApk?: (absPath: string) => void;
}

export const FilesApp: React.FC<FilesAppProps> = ({ fsRoot, setFsRoot, username, onOpenInEditor, onOpenApk }) => {
  const [currentPath, setCurrentPath] = useState<string>(`/home/${username}`);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);

  const currentNode = getNodeAtPath(fsRoot, currentPath);
  const children = currentNode?.type === 'dir' ? Object.values(currentNode.children || {}) : [];

  // Sort directories first, then alphabetical
  const sortedChildren = [...children].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  const navigateUp = () => {
    if (currentPath === '/') return;
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    setCurrentPath('/' + parts.join('/'));
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newFolderName.trim().replace(/[/\\]/g, '');
    if (!cleaned) return;
    const nextFs = cloneFs(fsRoot);
    const dir = getNodeAtPath(nextFs, currentPath);
    if (dir && dir.type === 'dir') {
      dir.children = dir.children || {};
      if (!dir.children[cleaned]) {
        dir.children[cleaned] = {
          type: 'dir',
          name: cleaned,
          permissions: 'drwxr-xr-x',
          owner: username,
          updatedAt: formatTimeStamp(),
          size: 4096,
          children: {},
        };
        setFsRoot(nextFs);
      }
    }
    setNewFolderName('');
    setShowNewFolder(false);
  };

  const handleDeleteNode = (name: string) => {
    const nextFs = cloneFs(fsRoot);
    const dir = getNodeAtPath(nextFs, currentPath);
    if (dir?.children?.[name]) {
      delete dir.children[name];
      setFsRoot(nextFs);
    }
  };

  const quickRoots = [
    { label: '홈', path: `/home/${username}` },
    { label: '스크립트', path: `/home/${username}/Scripts` },
    { label: 'Android /sdcard', path: '/sdcard' },
    { label: '시스템 /etc', path: '/etc' },
  ];

  return (
    <div className="flex h-full flex-col bg-stone-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-200/80 px-3 py-2.5 dark:border-zinc-800">
        <button
          type="button"
          onClick={navigateUp}
          disabled={currentPath === '/'}
          className="min-h-[40px] flex items-center gap-0.5 rounded-lg px-2 text-xs font-medium text-blue-600 disabled:opacity-35 dark:text-blue-400"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>상위</span>
        </button>
        <div className="min-w-0 px-2 text-center">
          <div className="truncate text-sm font-semibold">파일</div>
          <div className="truncate font-mono text-[11px] text-slate-500 dark:text-zinc-400">{currentPath}</div>
        </div>
        <button
          type="button"
          onClick={() => setShowNewFolder((v) => !v)}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-zinc-800"
          aria-label="새 폴더"
        >
          <FolderPlus className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Mount Bookmarks */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200/70 px-3 py-2 dark:border-zinc-800">
        {quickRoots.map((q) => {
          const active = currentPath === q.path;
          return (
            <button
              key={q.path}
              type="button"
              onClick={() => setCurrentPath(q.path)}
              className={`min-h-[34px] shrink-0 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-slate-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-slate-200/70 text-slate-700 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-300'
              }`}
            >
              {q.label}
            </button>
          );
        })}
      </div>

      {showNewFolder && (
        <form onSubmit={handleCreateFolder} className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="새 폴더 이름..."
            className="flex-1 rounded-lg border border-slate-200 bg-stone-50 px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800"
            autoFocus
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap"
          >
            생성
          </button>
        </form>
      )}

      {/* File List */}
      <div className="os-scroll flex-1 overflow-y-auto px-3 py-2">
        {sortedChildren.length === 0 ? (
          <div className="flex h-44 flex-col items-center justify-center text-center text-slate-400 dark:text-zinc-500">
            <HardDrive className="mb-2 h-7 w-7 opacity-60" />
            <p className="text-xs">이 디렉토리가 비어 있습니다</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/70 overflow-hidden rounded-2xl bg-white border border-slate-200/80 dark:divide-zinc-800 dark:bg-zinc-900 dark:border-zinc-800">
            {sortedChildren.map((node) => {
              const isScript = node.name.endsWith('.sh') || node.name.endsWith('.py');
              const childPath = currentPath === '/' ? `/${node.name}` : `${currentPath}/${node.name}`;
              return (
                <div
                  key={node.name}
                  className="flex min-h-[56px] items-center justify-between gap-2 px-3 py-2 hover:bg-slate-50 dark:hover:bg-zinc-800/60 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (node.type === 'dir') {
                        setCurrentPath(childPath);
                      } else if (node.name.toLowerCase().endsWith('.apk') && onOpenApk) {
                        onOpenApk(childPath);
                      } else {
                        onOpenInEditor(childPath);
                      }
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        node.type === 'dir'
                          ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400'
                          : isScript
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                            : 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300'
                      }`}
                    >
                      {node.type === 'dir' ? (
                        <Folder className="h-4.5 w-4.5" />
                      ) : isScript ? (
                        <FileCode2 className="h-4.5 w-4.5" />
                      ) : (
                        <FileText className="h-4.5 w-4.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium">{node.name}</div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400 font-mono tabular-nums">
                        <span>{node.permissions}</span>
                        <span aria-hidden="true">·</span>
                        <span>{node.type === 'dir' ? `${Object.keys(node.children || {}).length}항목` : `${node.size} B`}</span>
                      </div>
                    </div>
                    {node.type === 'dir' && <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
                  </button>

                  {currentPath !== '/' && currentPath !== '/etc' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteNode(node.name)}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      aria-label={`${node.name} 삭제`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
