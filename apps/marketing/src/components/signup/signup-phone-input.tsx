"use client"

import { type ClipboardEvent, type Ref, Suspense, useState } from "react"
import { CountrySearch, prefetchCountrySearch } from "./lazy-country-search"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@halaalvest/ui/components/input-group"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@halaalvest/ui/components/popover"
import { ChevronDownIcon, GlobeIcon } from "lucide-react"
import PhoneInput from "react-phone-number-input/input-max"
import {
  countryFlag,
  movePhoneToCountry,
  PHONE_COUNTRIES,
  parsePastedInternationalPhone,
  phoneCountry,
  phonePlaceholder,
} from "@/lib/international-phone"

/**
 * Phone InputGroup (ported from ewatrade's SignupPhoneInput): a flag picker and
 * calling code before the number. The value is E.164. Changing the country
 * keeps the typed digits; pasting "+44 …" switches the country.
 */
export function SignupPhoneInput({
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  country,
  id,
  inputRef,
  name,
  onBlur,
  onChange,
  onCountryChange,
  popupClassName,
  suggestedCountries,
  value,
}: {
  "aria-describedby"?: string
  "aria-invalid"?: boolean
  country: string
  id?: string
  inputRef?: Ref<HTMLInputElement>
  name?: string
  onBlur?: () => void
  onChange: (value: string) => void
  /** The user picked a country on the phone itself. */
  onCountryChange: (country: string) => void
  popupClassName: string
  /** ISO codes listed first: the cooperative's country, then Nigeria. */
  suggestedCountries: readonly string[]
  value: string
}) {
  const [open, setOpen] = useState(false)
  const selected = phoneCountry(country)
  const current = PHONE_COUNTRIES.find((item) => item.code === selected)
  function choose(code: string) {
    if (code !== selected) {
      onCountryChange(code)
      onChange(movePhoneToCountry(value, selected, code))
    }
    setOpen(false)
  }

  return (
    <InputGroup className="su-phone">
      <InputGroupAddon align="inline-start" className="gap-0 py-0 pl-0">
        <Popover onOpenChange={setOpen} open={open}>
          <PopoverTrigger
            onMouseEnter={prefetchCountrySearch}
            onFocus={prefetchCountrySearch}
            aria-label={
              current
                ? `Phone country: ${current.name}, +${current.callingCode}. Change country`
                : "Select phone country"
            }
            className="su-flag-btn"
          >
            {selected ? (
              <span aria-hidden="true" className="su-flag">
                {countryFlag(selected)}
              </span>
            ) : (
              <GlobeIcon
                aria-hidden="true"
                className="size-[18px] text-[var(--muted)]"
              />
            )}
            <ChevronDownIcon aria-hidden="true" className="su-chev" />
          </PopoverTrigger>
          <PopoverContent
            align="start"
            alignOffset={-6}
            className={`${popupClassName} w-[320px] max-w-[calc(100vw-32px)]`}
            sideOffset={10}
          >
            <PopoverTitle className="sr-only">Phone country</PopoverTitle>
            <Suspense fallback={<span role="status">Loading countries…</span>}>
              <CountrySearch
                kind="phone"
                suggested={suggestedCountries}
                selected={selected}
                onSelect={choose}
              />
            </Suspense>
          </PopoverContent>
        </Popover>
        <span aria-label="Calling code" className="su-calling">
          {current ? `+${current.callingCode}` : "+"}
        </span>
      </InputGroupAddon>
      <PhoneInput
        aria-describedby={describedBy}
        aria-invalid={invalid}
        autoComplete="tel-national"
        country={selected}
        id={id}
        inputComponent={InputGroupInput}
        inputMode="tel"
        international={selected ? true : undefined}
        name={name}
        onBlur={onBlur}
        onChange={(next) => onChange(next ?? "")}
        onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
          const pasted = parsePastedInternationalPhone(
            event.clipboardData.getData("text")
          )
          if (!pasted) return
          event.preventDefault()
          onCountryChange(pasted.country)
          onChange(pasted.number)
        }}
        placeholder={phonePlaceholder(selected)}
        ref={inputRef}
        value={value || undefined}
        withCountryCallingCode={selected ? false : undefined}
      />
    </InputGroup>
  )
}
