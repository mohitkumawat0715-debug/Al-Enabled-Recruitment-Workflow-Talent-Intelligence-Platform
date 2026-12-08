'use client';

import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  STAGE_COLORS,
  STAGE_LABELS,
  STAGES,
  type ApplicationSummary,
  type Stage,
} from '@/types';
import { Calendar, CheckSquare, MapPin } from 'lucide-react';

interface KanbanBoardProps {
  applications: ApplicationSummary[];
  onSelect: (id: string) => void;
  onMoveStage: (applicationId: string, newStage: Stage) => void;
}

function KanbanCard({
  app,
  onSelect,
}: {
  app: ApplicationSummary;
  onSelect: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: app.id,
      data: { stage: app.stage },
    });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onSelect(app.id)}
      className={`bg-white rounded-lg border border-slate-200 p-3.5 shadow-sm hover:border-indigo-300 cursor-grab active:cursor-grabbing transition select-none ${
        isDragging ? 'opacity-60 ring-2 ring-indigo-500 z-20' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-sm text-slate-900 leading-snug">
          {app.role}
        </h3>
        {typeof app.matchScore === 'number' && (
          <span className="shrink-0 text-[11px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
            {app.matchScore}%
          </span>
        )}
      </div>

      <p className="text-xs font-medium text-slate-600 mt-1">
        {app.company.name}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
        {app.location && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {app.location}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {new Date(app.appliedAt).toLocaleDateString()}
        </span>
        <span className="inline-flex items-center gap-1">
          <CheckSquare className="w-3 h-3" />
          {app._count?.tasks ?? 0} tasks
        </span>
      </div>
    </div>
  );
}

function StageColumn({
  stage,
  items,
  onSelect,
}: {
  stage: Stage;
  items: ApplicationSummary[];
  onSelect: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl border min-h-[420px] p-3 transition ${
        isOver
          ? 'bg-indigo-50/60 border-indigo-300'
          : 'bg-slate-100/80 border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between mb-3 px-1">
        <span
          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${STAGE_COLORS[stage]}`}
        >
          {STAGE_LABELS[stage]}
        </span>
        <span className="text-xs font-semibold text-slate-500">
          {items.length}
        </span>
      </div>

      <div className="space-y-2.5 flex-1">
        {items.map((app) => (
          <KanbanCard key={app.id} app={app} onSelect={onSelect} />
        ))}
        {items.length === 0 && (
          <div className="h-24 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-xs text-slate-400">
            Drop card here
          </div>
        )}
      </div>
    </div>
  );
}

export function KanbanBoard({
  applications,
  onSelect,
  onMoveStage,
}: KanbanBoardProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const applicationId = String(active.id);
    const targetStage = over.id as Stage;
    const currentStage = active.data.current?.stage as Stage | undefined;

    if (targetStage && currentStage && targetStage !== currentStage) {
      onMoveStage(applicationId, targetStage);
    }
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {STAGES.map((stage) => (
          <StageColumn
            key={stage}
            stage={stage}
            items={applications.filter((app) => app.stage === stage)}
            onSelect={onSelect}
          />
        ))}
      </div>
    </DndContext>
  );
}
