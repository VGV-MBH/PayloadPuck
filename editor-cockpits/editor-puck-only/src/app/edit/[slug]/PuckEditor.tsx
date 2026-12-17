'use client'

import { Puck, type Data } from '@puckeditor/core'
import '@puckeditor/core/puck.css'
import { useCallback, useState } from 'react'
import { initialData, puckConfig } from '@/lib/puck-config'

/**
 * Der Puck-Editor.
 *
 * Diese EINE Zeile ist der ganze visuelle Editor:
 *   <Puck config={puckConfig} data={data} onPublish={save} />
 *
 * Puck baut daraus automatisch:
 *   - links das "Elemente hinzufügen"-Panel (gruppiert nach `categories`)
 *   - rechts das Feld-Panel für das ausgewählte Element
 *   - die Seiten-Canvas in der Mitte, in der Elemente DIREKT bearbeitbar sind
 *   - Drag-&-Drop inkl. Einfüge-Markern
 *   - Undo/Redo im Kopfbereich
 *
 * Genau das fehlt dem Payload-Blocks-Formular aus P1.
 */
export function PuckEditor({ slug, data }: { slug: string; data: unknown }) {
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  const save = useCallback(
    async (next: Data) => {
      setStatus('saving')
      try {
        const res = await fetch('/api/page', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug, data: next }),
        })
        setStatus(res.ok ? 'saved' : 'error')
      } catch {
        setStatus('error')
      }
    },
    [slug],
  )

  const hasContent =
    data && typeof data === 'object' && 'content' in (data as Record<string, unknown>)

  return (
    <>
      <div
        style={{
          borderBottom: '1px solid #e3e6ea',
          background: '#fff',
          padding: '10px 16px',
          display: 'flex',
          gap: 12,
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 100,
        }}
      >
        <strong style={{ fontSize: 14 }}>Cockpit V1 · Puck</strong>
        <span style={{ fontSize: 12, color: '#667085' }}>
          Wie intuitiv ist das für einen Nicht-Techniker?
        </span>
        <span
          style={{
            marginLeft: 'auto',
            fontSize: 12,
            color: status === 'error' ? '#b42318' : status === 'saved' ? '#047857' : '#667085',
          }}
        >
          {status === 'saving' && 'Speichert …'}
          {status === 'saved' && '✓ Gespeichert'}
          {status === 'error' && '⚠ Fehler beim Speichern'}
          {status === 'idle' && ''}
        </span>
      </div>

      <Puck
        config={puckConfig}
        data={(hasContent ? (data as Data) : (initialData as unknown as Data))}
        onPublish={save}
      />
    </>
  )
}
