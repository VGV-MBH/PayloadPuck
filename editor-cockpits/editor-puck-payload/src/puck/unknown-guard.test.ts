import { describe, it, expect } from 'vitest'
import { collectUnknownComponentTypes, collectUsedComponentTypes } from './unknown-guard'

/**
 * Regressionstest für den stillschweigenden Blockverlust.
 *
 * Hintergrund: Puck überspringt einen Block, dessen Typ die Config nicht
 * kennt — ohne Fehler, ohne Warnung. Real passiert mit dem Plugin-`Accordion`:
 * `editorConfig` ist ein `'use client'`-Modul und im Server-Graphen eine leere
 * Client-Referenz. Die Renderer-Config kannte nur unsere 11 Widgets, der
 * `Accordion`-Block verschwand von der veröffentlichten Seite.
 *
 * Diese Tests sichern die Erkennung ab.
 */

const config = {
  components: {
    HeaderBar: {},
    HeroSlider: {},
    AccordionFaq: {},
    CookieBanner: {},
  },
} as never

describe('collectUsedComponentTypes', () => {
  it('liest content, root.content und alle zones', () => {
    const daten = {
      content: [{ type: 'HeaderBar' }, { type: 'HeroSlider' }],
      root: { content: [{ type: 'AccordionFaq' }] },
      zones: {
        side: { content: [{ type: 'CookieBanner' }] },
        footer: { content: [{ type: 'HeaderBar' }] },
      },
    }

    expect(collectUsedComponentTypes(daten).sort()).toEqual([
      'AccordionFaq',
      'CookieBanner',
      'HeaderBar',
      'HeroSlider',
    ])
  })

  it('entfernt Duplikate', () => {
    expect(collectUsedComponentTypes({ content: [{ type: 'HeaderBar' }, { type: 'HeaderBar' }] })).toEqual([
      'HeaderBar',
    ])
  })

  it('überlebt kaputte Daten ohne Absturz', () => {
    expect(collectUsedComponentTypes(null)).toEqual([])
    expect(collectUsedComponentTypes(undefined)).toEqual([])
    expect(collectUsedComponentTypes({})).toEqual([])
    expect(collectUsedComponentTypes({ content: null })).toEqual([])
    expect(collectUsedComponentTypes({ content: [{}] })).toEqual([])
    expect(collectUsedComponentTypes({ zones: { a: {} } })).toEqual([])
  })
})

describe('collectUnknownComponentTypes', () => {
  it('meldet einen unbekannten Blocktyp — der eigentliche Fehlerfall', () => {
    const daten = { content: [{ type: 'HeaderBar' }, { type: 'Accordion' }] }
    expect(collectUnknownComponentTypes(daten, config)).toEqual(['Accordion'])
  })

  it('meldet nichts, wenn alle Typen bekannt sind', () => {
    const daten = { content: [{ type: 'HeaderBar' }, { type: 'AccordionFaq' }] }
    expect(collectUnknownComponentTypes(daten, config)).toEqual([])
  })

  it('meldet auch unbekannte Typen in zones', () => {
    const daten = { zones: { side: { content: [{ type: 'Divider' }] } } }
    expect(collectUnknownComponentTypes(daten, config)).toEqual(['Divider'])
  })

  it('meldet bei leerer Config alle Typen', () => {
    const leer = { components: {} } as never
    expect(collectUnknownComponentTypes({ content: [{ type: 'HeaderBar' }] }, leer)).toEqual([
      'HeaderBar',
    ])
  })
})
