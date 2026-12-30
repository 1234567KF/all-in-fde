# Style A · Crimson Formal（红色主题正式汇报）

中式企业正式汇报的单风格设计系统。**代码附录见 [../templates.md](../templates.md)**。

## Design Tokens

```javascript
// Colors (hex, no # prefix — pptxgenjs convention)
const C = {
  red: "C00000",       // Primary accent: titles, borders, bars, badges
  dark: "333333",      // Secondary text, subtitles
  black: "000000",     // Body text
  white: "FFFFFF",     // Backgrounds, badge text
  lightGray: "F5F5F5", // Card/box fill
  medGray: "E8E8E8",   // Table borders
  bodyBg: "FAFAFA",    // Content box fill
};

// Typography
const FONT = "Microsoft YaHei";  // All text uses this single font
// Title sizes: 48pt (cover), 40pt (section divider), 30pt (TOC header), 24pt (section label)
// Body sizes: 18pt (cover date), 16pt (subtitle), 14pt (sub-labels), 13pt (bullets), 11-12pt (tables)
// Heading: bold; Body: regular

// Shadow factory (always use factory, never shared object)
const shadowFn = () => ({
  type: "outer", blur: 4, offset: 2, angle: 135, color: "000000", opacity: 0.10,
});
```

## Spacing Rules

| Rule | Value |
|------|-------|
| Side margins | >= 0.5" (content boxes start at x=0.5) |
| Section title from top bar | y=0.2 (top bar ends at 0.06) |
| Inter-box gaps | >= 0.15" between bordered boxes |
| Bottom content to bottom bar | >= 0.35" (bottom bar at y=5.565) |
| Top/bottom decorative bars | x=0, w=10, h=0.06 |
| Section divider underline | Match heading width: ~3.5" for 5 chars, ~6" for 8 chars |

## Slide Templates

### 1. Cover (封面)

- White background
- Red top bar + red bottom bar
- Title: 36pt bold red, centered, y=1.4
- Subtitle: 16pt dark gray, centered, y=2.7
- Date: 18pt bold red, centered, y=4.2

### 2. Table of Contents (汇报内容)

- "汇报内容" header: 30pt bold red, centered
- Red LINE divider (w=3, centered under header)
- Section items: 24pt bold red, left-aligned, spaced 1.0" apart
- Red top/bottom bars

### 3. Section Divider (章节分隔页)

- Section title: 40pt bold red, left-aligned at x=1
- Red underline (LINE shape, width matches heading)
- Positioned at y=2.0 with underline at y=3.3
- Red top/bottom bars

### 4. Content — Bordered Boxes (红框内容页)

- Section label: 24pt bold red, top-left at y=0.2
- Red-bordered RECTANGLE boxes (line: red 1.5pt, fill: bodyBg)
- Sub-labels inside boxes: 14pt bold red
- Bullet text: 13pt black, using `bullet: true`
- Box internal padding: 0.2" left (text x = box x + 0.2)

### 5. Content — Flow Cards + Table (流程卡片+表格页)

- Numbered OVAL badges: red fill, white text (18pt bold)
- Step RECTANGLE cards: white fill, red border 1.2pt, shadow
- Arrow glyphs (▶) in red between cards
- Table: red header row (white text), gray borders
- Table row height: 0.35", autoPage: false

### 6. Content — Table + Value Cards (表格+价值卡片页)

- Component table at top (same table style)
- Numbered cards below: RECTANGLE with red border, shadow
- Card number: 16pt bold red
- Card title: 14pt bold dark
- Card description: 11pt gray ("666666")

### 7. Thank You (感谢页)

- "感谢聆听": 48pt bold red, centered, y=1.5
- "THANK YOU": 18pt bold dark, charSpacing=6, centered, y=3.2
- Red top/bottom bars

## QA Checklist (Style A)

- [ ] All slides have red top bar (y=0, h=0.06) and bottom bar (y=5.565, h=0.06)
- [ ] Side margins >= 0.5" on content slides
- [ ] No content closer than 0.35" to bottom bar
- [ ] Section divider underlines match heading width
- [ ] Table content does not overflow or collide with bottom bar
- [ ] Cards/boxes have consistent spacing (>= 0.15" gaps)
- [ ] Chinese quotation marks use unicode escapes (\u201C / \u201D) in JS strings
- [ ] Shadow objects use factory function (never shared references)
- [ ] All colors without # prefix (pptxgenjs hex format)
- [ ] `bullet: true` used instead of unicode bullet characters
- [ ] `breakLine: true` between text segments in arrays

## Usage

1. Import `pptxgenjs` and set `layout = "LAYOUT_16x9"`
2. Copy the design tokens (colors, font, shadowFn)
3. Plan slide sequence: Cover → TOC → [Section Divider → Content slides]... → Thank You
4. For each slide, apply the matching template from above
5. Run the QA checklist
6. Output as `.pptx`

For complete PptxGenJS code examples for each slide type, see [../templates.md](../templates.md).
