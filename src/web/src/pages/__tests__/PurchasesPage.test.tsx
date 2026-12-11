import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { savePurchase, type PurchaseRecord } from '../../purchases'
import { PurchasesPage } from '../PurchasesPage'

const storageKey = 'doc-licensing.purchases'
const document = {
  id: 1,
  code: 'ISO-9001',
  title: 'Quality Management',
  description: 'Sample',
  price: 129,
  currency: 'ILS',
  category: 'Management',
}

const legacyPurchase: PurchaseRecord = {
  documentId: document.id,
  code: document.code,
  title: document.title,
  purchaseId: 26,
  paymentReference: 'FAKE-example',
  amountPaid: document.price,
  currency: document.currency,
  buyerName: 'Demo Buyer',
  createdAt: '2026-12-10T12:00:00.000Z',
  downloadUrl: '/api/documents/1/download?purchase=26',
}

describe('PurchasesPage', () => {
  afterEach(() => vi.useRealTimers())

  it('keeps a legacy purchase visible without offering its old download URL', () => {
    localStorage.setItem(storageKey, JSON.stringify([legacyPurchase]))

    render(<PurchasesPage />)

    expect(screen.getByText('Quality Management')).toBeInTheDocument()
    expect(screen.getByText(/no supported download link/i)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /download pdf/i })).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(storageKey)!)).toEqual([legacyPurchase])
  })

  it('shows the saved deadline and removes the download action when it expires', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'))
    const downloadExpiresAt = '2026-12-11T12:01:00.000Z'
    savePurchase(document, {
      purchaseId: 27,
      paymentReference: 'FAKE-example',
      amountPaid: document.price,
      currency: document.currency,
      downloadUrl: '/api/documents/1/download?purchase=27&access=demo-grant',
      downloadExpiresAt,
    }, 'Demo Buyer')

    render(<PurchasesPage />)

    expect(screen.getByRole('link', { name: /download pdf/i }))
      .toHaveAttribute('href', expect.stringContaining('purchase=27&access=demo-grant'))
    expect(screen.getByText(/available until/i)).toBeInTheDocument()

    act(() => vi.advanceTimersByTime(60_000))

    expect(screen.queryByRole('link', { name: /download pdf/i })).not.toBeInTheDocument()
    expect(screen.getByText(/download link has expired/i)).toBeInTheDocument()
    expect(screen.getByText('Quality Management')).toBeInTheDocument()
  })
})
