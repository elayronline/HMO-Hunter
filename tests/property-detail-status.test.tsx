import { describe, it, expect } from "vitest"
import "@testing-library/jest-dom/vitest"
import { render, screen } from "@testing-library/react"
import { HeroMetricsBar } from "@/components/hero-metrics-bar"
import { headline } from "@/components/property-detail-page"
import { categorise, LICENCE_LABELS } from "@/lib/properties/category"
import type { Property } from "@/lib/types/database"

/**
 * The live case, 13 The Village Street, Leeds: a licence-register record
 * (stored as listing_type "rent"), no price, licence_status "active" from the
 * register, published expiry 15 October 2025. The detail page called it
 * "RENT TO HMO · POA · Per month" and "Licensed HMO"; the list card for the
 * same row said "licence term ended". The two views must agree.
 */
const registerRecord = {
  id: "567bbea5",
  address: "13 The Village Street Burley Leeds LS4 2PR",
  city: "Leeds",
  listing_type: "rent",
  source_name: "PropertyData HMO",
  purchase_price: null,
  price_pcm: null,
  bedrooms: 5,
  bathrooms: 2,
  gross_internal_area_sqm: 120,
  licensed_hmo: true,
  licence_status: "active",
  hmo_licence_expiry: "2025-10-15",
  article_4_status: "in_force",
} as unknown as Property

const NOW = new Date("2026-12-09")

describe("property detail page: status follows categorise(), as the list does", () => {
  it("does not present a register record as a rental or give it a price", () => {
    const category = categorise(registerRecord, NOW)
    expect(category.market).toBe("off_market")
    const top = headline(registerRecord, category.market)
    expect(top.value).toBe("Existing HMO")
    expect(top.value).not.toMatch(/POA|month/i)
    expect(top.label).not.toMatch(/per month/i)
  })

  it("does not call a licence whose term has run out 'Licensed'", () => {
    const { licence } = categorise(registerRecord, NOW)
    expect(licence).toBe("licence_term_ended")
    expect(LICENCE_LABELS[licence]).not.toBe("Licensed")
  })

  it("shows rent only as evidence on a live letting advert", () => {
    const advert = { ...registerRecord, source_name: "zoopla", price_pcm: 3500 } as Property
    const category = categorise(advert, NOW)
    expect(category.market).toBe("let_listed")
    expect(headline(advert, category.market).label).toMatch(/not a price/)
  })

  it("prices a for-sale property, and says so plainly when it has none", () => {
    const forSale = { ...registerRecord, listing_type: "purchase", purchase_price: 450000 } as Property
    expect(headline(forSale, "for_sale").value).toBe("£450,000")
    const noPrice = { ...forSale, purchase_price: null } as Property
    expect(headline(noPrice, "for_sale").value).toBe("Price on application")
  })
})

describe("HeroMetricsBar on an off-market register record", () => {
  it("shows what the register holds, not empty rental metrics", () => {
    render(<HeroMetricsBar property={registerRecord} />)
    expect(screen.queryByText(/Let At/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Rent\/Room/i)).not.toBeInTheDocument()
    expect(screen.getByText("Rooms")).toBeInTheDocument()
    expect(screen.getByText("120 m²")).toBeInTheDocument()
    expect(screen.getByText("Oct 2025")).toBeInTheDocument()
  })

  it("grades nothing it did not measure", () => {
    render(<HeroMetricsBar property={registerRecord} />)
    expect(screen.queryByText("Average")).not.toBeInTheDocument()
  })
})
