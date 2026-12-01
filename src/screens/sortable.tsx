// Listas que se ordenan arrastrando. Se arrastra desde el asa (⋮⋮), así tocar la fila sigue abriéndola.
// Funciona con dedo, ratón y teclado (espacio para coger, flechas para mover, espacio para soltar).
import {
  closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core'
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers'
import {
  SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { HTMLAttributes, ReactNode } from 'react'

export type HandleProps = HTMLAttributes<HTMLButtonElement> & { ref(el: HTMLElement | null): void }

type Item = { id: string; name: string }

export function SortableList<T extends Item>({ items, onMove, children }: {
  items: T[]
  onMove(from: number, to: number): void
  children(item: T, handle: HandleProps): ReactNode
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const name = (id: unknown) => items.find((i) => i.id === id)?.name ?? ''
  const pos = (id: unknown) => items.findIndex((i) => i.id === id) + 1
  const end = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    onMove(items.findIndex((i) => i.id === active.id), items.findIndex((i) => i.id === over.id))
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      accessibility={{
        screenReaderInstructions: { draggable: 'Pulsa espacio para coger la tarea, las flechas para moverla y espacio otra vez para soltarla. Escape cancela.' },
        announcements: {
          onDragStart: ({ active }) => `Has cogido ${name(active.id)}.`,
          onDragOver: ({ active, over }) => (over ? `${name(active.id)} va a la posición ${pos(over.id)}.` : undefined),
          onDragEnd: ({ active, over }) => (over ? `${name(active.id)} se queda en la posición ${pos(over.id)}.` : `${name(active.id)} se queda donde estaba.`),
          onDragCancel: ({ active }) => `Cancelado: ${name(active.id)} se queda donde estaba.`,
        },
      }}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        {items.map((item) => <Row key={item.id} id={item.id}>{(h) => children(item, h)}</Row>)}
      </SortableContext>
    </DndContext>
  )
}

function Row({ id, children }: { id: string; children(handle: HandleProps): ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <div ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition, position: 'relative', zIndex: isDragging ? 2 : undefined }}
      className={isDragging ? 'rounded-xl bg-white shadow-lg' : undefined}>
      {children({ ref: setActivatorNodeRef, ...attributes, ...listeners } as HandleProps)}
    </div>
  )
}
