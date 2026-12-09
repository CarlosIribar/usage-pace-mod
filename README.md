# usage-pace

A Claude Code mod that shows how your monthly **Extra usage** spend compares to an even pace across the month's weekdays.

A small bar floats above the message box, right-aligned with it:

- **Solid cells**: what you have spent so far this month.
- **Thin line**: how far you could be by today, with the monthly limit spread evenly over the weekdays (Mon-Fri). Weekends add nothing; a weekend that opens the month already counts the first weekday.
- **Dotted cells**: what is left.

The color says how you are doing against that pace: green at or under it, amber up to 1.2x, red past that. Click the bar for the exact figures, for example `$45.32 / $200 · $15.55 under pace`.

The figures come from Claude Code's own usage data, refreshed when a turn ends and every 5 minutes. The bar hides itself when Extra usage is off or the figures can't be read. The limit is assumed to reset on the 1st of each calendar month.

It draws in the Claude desktop app (Code tab). The pace line needs a surface that draws fractions of a cell, so it does not show in a terminal.

## Install

You need access to this repository on GitHub and GitHub set up on your computer. Then, at the prompt of a Claude Code session in a terminal:

```
/plugin install usage-pace --marketplace CarlosIribar/usage-pace-mod
```

Answer `y` to add the marketplace, then pick a scope (user, to have it in every project). It loads in every new conversation from then on, the desktop app included.

## Update

```
claude plugin update usage-pace
```

## Tuning

The constants at the top of `hooks/register.tsx`:

- `BAR`: the bar's width, in cells.
- `ALIGN_RIGHT`: pulls the bar's right end onto the message box's edge.
- `GAP_ABOVE`: air between the bar and the message box.
- `POLL_MS`: how often the figures refresh.

The pace thresholds (`1` and `1.2`) are in `hooks/pace.ts`.
