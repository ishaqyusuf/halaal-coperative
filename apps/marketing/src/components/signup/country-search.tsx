import {
  cooperativeCountryCodes,
  cooperativeCountryOptions,
  defaultCooperativeCountry,
  type CooperativeCountry,
} from "@halaalvest/domain"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@halaalvest/ui/components/command"
import { countryFlag, PHONE_COUNTRIES } from "@/lib/international-phone"

type Props =
  | {
      kind: "cooperative"
      selected: CooperativeCountry | null
      onSelect: (value: CooperativeCountry) => void
    }
  | {
      kind: "phone"
      selected?: string
      suggested: readonly string[]
      onSelect: (value: string) => void
    }

const cooperativeOptions = [...cooperativeCountryOptions].sort((a, b) =>
  a.localeCompare(b, "en")
)

export default function CountrySearch(props: Props) {
  const options =
    props.kind === "cooperative"
      ? cooperativeOptions.map((name) => ({
          name,
          code: cooperativeCountryCodes[name],
          callingCode: "",
          priority: name === defaultCooperativeCountry ? 0 : -1,
          checked: name === props.selected,
          select: () => props.onSelect(name),
        }))
      : PHONE_COUNTRIES.map(({ code, name, callingCode }) => ({
          name,
          code,
          callingCode: "+" + callingCode,
          priority: props.suggested.indexOf(code),
          checked: code === props.selected,
          select: () => props.onSelect(code),
        }))

  function renderItem(option: (typeof options)[number]) {
    return (
      <CommandItem
        data-checked={option.checked}
        key={option.code}
        onSelect={option.select}
        value={[option.name, option.code, option.callingCode]
          .filter(Boolean)
          .join(" ")}
      >
        <span aria-hidden="true" className="su-flag">
          {countryFlag(option.code)}
        </span>
        <span className="su-item-name">{option.name}</span>
        {option.callingCode && (
          <span className="su-item-code">{option.callingCode}</span>
        )}
      </CommandItem>
    )
  }

  const suggested = options
    .filter((o) => o.priority >= 0)
    .sort((a, b) => a.priority - b.priority)
  return (
    <Command>
      <CommandInput
        autoFocus
        aria-label={
          props.kind === "phone"
            ? "Search country or calling code"
            : "Search countries"
        }
        placeholder={
          props.kind === "phone" ? "Search country or code" : "Search countries"
        }
      />
      <CommandList>
        <CommandEmpty>No country found.</CommandEmpty>
        {suggested.length > 0 && (
          <>
            <CommandGroup heading="Suggested">
              {suggested.map(renderItem)}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}
        <CommandGroup heading="All countries">
          {options.filter((o) => o.priority < 0).map(renderItem)}
        </CommandGroup>
      </CommandList>
    </Command>
  )
}
