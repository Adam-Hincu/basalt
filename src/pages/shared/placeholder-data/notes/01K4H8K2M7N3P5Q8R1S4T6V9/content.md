# Markdown Preview

> A kitchen-sink Markdown document for stress-testing rendering, typography, spacing, overflow, syntax highlighting, nesting, and interactive preview components.

---

# Heading 1

## Heading 2

### Heading 3

#### Heading 4

##### Heading 5

###### Heading 6

Normal paragraph text. This sentence contains **bold text**, *italic text*, ***bold italic text***, ~~strikethrough text~~, `inline code`, and <u>underlined HTML text</u>.

Here is text with escaped Markdown: \*not italic\*, \**not bold\**, \# not a heading, and \`not code\`.

Here is a very long line for overflow testing: Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua — abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.

---

## Links

[Normal link](https://example.com)

[Link with title](https://example.com "Example title")

<https://example.com>

<hello@example.com>

[Reference-style link][example]

[example]: https://example.com "Reference link"

---

## Emphasis

**Bold**

__Bold with underscores__

*Italic*

_Italic with underscores_

***Bold + italic***

___Bold + italic with underscores___

~~Strikethrough~~

**Bold containing _italic_ text**

***Nested emphasis with `inline code`***

---

## Blockquotes

> This is a blockquote.

> This blockquote has multiple lines.
>
> It also has multiple paragraphs.
>
> **Bold**, *italic*, and `code` should work inside it.

> Level 1
>
>> Level 2
>>
>>> Level 3
>>>
>>>> Level 4

> ### Heading inside a quote
>
> - List item
> - Another item
>
> ```js
> console.log("Code inside a blockquote");
> ```

---

## Unordered Lists

- Item one
- Item two
- Item three

* Asterisk item
* Another item

+ Plus item
+ Another item

### Nested Unordered List

- Parent
  - Child
    - Grandchild
      - Great-grandchild
        - Deeply nested item
- Second parent

### Mixed List

- Unordered
  1. Ordered child
  2. Ordered child
     - Unordered grandchild
     - Another grandchild
- Back to unordered

---

## Ordered Lists

1. First
2. Second
3. Third

1. Nested
   1. Child
   2. Child
      1. Grandchild
      2. Grandchild
2. Next parent

10. Starts at ten
11. Eleven
12. Twelve

---

## Task Lists

- [x] Completed task
- [ ] Incomplete task
- [x] Another completed task
  - [x] Nested completed task
  - [ ] Nested incomplete task
    - [ ] Deeply nested task

---

## Inline Code

Use `npm install` to install the package.

Inline code containing Markdown-like characters: `**not bold**`.

Inline HTML-ish code: `<Component prop="value" />`.

---

## Fenced Code Blocks

### JavaScript

```javascript
const greeting = "Hello, Markdown!";

function sayHello(name) {
  console.log(`${greeting} ${name}`);
}

sayHello("world");
```

### TypeScript / TSX

```tsx
type ButtonProps = {
  children: React.ReactNode;
  disabled?: boolean;
};

export function Button({
  children,
  disabled = false,
}: ButtonProps) {
  return (
    <button disabled={disabled}>
      {children}
    </button>
  );
}
```

### Python

```python
def fibonacci(n: int) -> list[int]:
    values = [0, 1]

    while len(values) < n:
        values.append(values[-1] + values[-2])

    return values[:n]

print(fibonacci(10))
```

### JSON

```json
{
  "name": "markdown-preview",
  "enabled": true,
  "count": 42,
  "tags": ["markdown", "preview", "stress-test"],
  "config": {
    "nested": true,
    "value": null
  }
}
```

### CSS

```css
.markdown-preview {
  max-width: 72rem;
  margin-inline: auto;
  line-height: 1.6;
}

.markdown-preview pre {
  overflow-x: auto;
}
```

### Bash

```bash
npm install
npm run dev

echo "Hello, world"
```

### SQL

```sql
SELECT
  users.id,
  users.name,
  COUNT(posts.id) AS post_count
FROM users
LEFT JOIN posts ON posts.user_id = users.id
GROUP BY users.id, users.name
ORDER BY post_count DESC;
```

### Plain Text

```text
This is plain text.

    Indentation should remain intact.

Tabs, spaces, punctuation:
!@#$%^&*()_+-=[]{}|;:'",.<>/?
```

### No Language

```
No syntax highlighting should be applied here.
```

### Long Code Line

```javascript
const absurdlyLongVariableNameForTestingHorizontalOverflow = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
```

---

## Indented Code

    function oldSchoolMarkdown() {
      return "Indented code block";
    }

---

## Tables

| Left aligned | Center aligned | Right aligned |
| :----------- | :------------: | ------------: |
| Alpha        | Beta           | 123           |
| Gamma        | Delta          | 456           |
| **Bold**     | *Italic*       | `code`        |
| [Link](https://example.com) | ~~Strike~~ | 789 |

### Wide Table

| Column 1 | Column 2 | Column 3 | Column 4 | Column 5 | Column 6 | Column 7 | Column 8 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A | B | C | D | E | F | G | H |
| Long content designed to test horizontal sizing and overflow | More content | More content | More content | More content | More content | More content | End |

---

## Horizontal Rules

---

***

___

---

## Images

![Example image](https://picsum.photos/800/400)

![Small example](https://picsum.photos/200/200 "Image title")

[![Linked image](https://picsum.photos/400/200)](https://example.com)

### Broken Image

![This image should fail gracefully](https://example.invalid/does-not-exist.png)

---

## Footnotes

Here is a sentence with a footnote.[^1]

Here is another footnote with a longer identifier.[^long-note]

[^1]: This is the first footnote.

[^long-note]: This is a longer footnote.

    It contains another paragraph and indentation.

---

## Definition Lists

Term 1
: Definition for term 1.

Term 2
: Definition for term 2.
: A second definition for term 2.

---

## HTML

<div>
  <strong>Raw HTML block</strong>
  <p>This tests whether the renderer allows or sanitizes HTML.</p>
</div>

<details>
  <summary>Expandable details</summary>

  Hidden content inside the details element.

  - Item one
  - Item two

</details>

<kbd>Ctrl</kbd> + <kbd>K</kbd>

H<sub>2</sub>O

x<sup>2</sup>

<mark>Highlighted text</mark>

<del>Deleted text</del>

<ins>Inserted text</ins>

<abbr title="HyperText Markup Language">HTML</abbr>

---

## Escaping

\* literal asterisk

\_ literal underscore

\# literal hash

\[ literal bracket

\] literal bracket

\( literal parenthesis

\) literal parenthesis

\> literal greater-than sign

\` literal backtick

\\ literal backslash

---

## Special Characters

Ampersand: &

Less than: <

Greater than: >

Quotes: "Hello" 'World'

Typography: – — … © ® ™

Currency: $ € £ ¥ ₹ ₿

Math-ish characters: ± × ÷ ≠ ≤ ≥ ∞ √ ∑ ∏ ∫

Arrows: ← → ↑ ↓ ↔ ⇒ ⇢

Symbols: ✓ ✗ ★ ☆ ♥ ♠ ♣ ♦

---

## Unicode

English: Hello world

Romanian: Salut, lume! ă â î ș ț

French: Bonjour le monde! é è ê ç

German: Grüße! ä ö ü ß

Spanish: ¡Hola mundo! ñ á é í ó ú

Greek: Γειά σου Κόσμε

Cyrillic: Привет, мир!

Arabic: مرحبا بالعالم

Hebrew: שלום עולם

Hindi: नमस्ते दुनिया

Japanese: こんにちは世界

Korean: 안녕하세요 세계

Chinese: 你好，世界

Emoji: 😀 🚀 🔥 ❤️ 👍 🧪 🧑‍💻 🌍 🎉

Emoji modifiers: 👋🏻 👋🏽 👋🏿

Emoji sequence: 👨‍👩‍👧‍👦 👩‍💻 🏳️‍🌈

---

## Math / LaTeX

Inline math:

$E = mc^2$

Another inline expression: $\sqrt{a^2 + b^2}$

Block math:

$$
E = mc^2
$$

$$
\frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
$$

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

---

## Mermaid

```mermaid
flowchart TD
    A[Markdown Source] --> B[Parser]
    B --> C[AST]
    C --> D[Renderer]
    D --> E[Preview]
    E --> F{Looks correct?}
    F -->|Yes| G[Ship it]
    F -->|No| A
```

---

## Nested Formatting Torture Test

> ### Blockquote heading
>
> 1. Ordered item
>    - **Bold unordered child**
>    - *Italic unordered child*
>      - `inline code`
>      - [A link](https://example.com)
>
> 2. Another item
>
>    ```typescript
>    const nested = {
>      markdown: true,
>      depth: 4,
>    };
>    ```
>
>> Nested quote with **bold**, *italic*, ~~strike~~, and `code`.

---

## Paragraph Stress Test

This paragraph contains **bold**, *italic*, ***bold italic***, ~~strikethrough~~, `inline code`, [a hyperlink](https://example.com), an emoji 🚀, Unicode șțîăâ, a footnote[^stress], and some special characters © ™ → ≤ ≥ all at once to test line-height, wrapping, baseline alignment, font fallback, spacing, and inline component composition.

[^stress]: Stress-test footnote.

---

## Whitespace

Paragraph one.

Paragraph two after one blank line.


Paragraph three after two blank lines.



Paragraph four after three blank lines.

Text with  
a forced line break created by two trailing spaces.

---

## Very Short Content

a

**b**

`c`

---

## Very Long Word

pneumonoultramicroscopicsilicovolcanoconiosispneumonoultramicroscopicsilicovolcanoconiosispneumonoultramicroscopicsilicovolcanoconiosis

---

## URL Overflow

https://example.com/this/is/an/intentionally/extremely/long/url/designed/to/test/wrapping/overflow/and/layout/behavior/inside/the/markdown/preview/component?one=abcdefghijklmnopqrstuvwxyz&two=012345678901234567890123456789

---

## Character Repetition

................................................................................

--------------------------------------------------------------------------------

________________________________________________________________________________

AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA

---

## Empty-ish Elements

> Empty-ish blockquote

- 
- Item after empty item

1. 
2. Ordered item after empty item

---

## GitHub-ish Extras

### Autolink

https://github.com/

### Issue-ish Text

#123

### Mentions-ish Text

@example

### SHA-ish Text

`0123456789abcdef0123456789abcdef01234567`

---

## Alerts / Callouts

> [!NOTE]
> Useful information that users should notice.

> [!TIP]
> Helpful advice for doing something better.

> [!IMPORTANT]
> Essential information.

> [!WARNING]
> Something that deserves attention.

> [!CAUTION]
> Potentially risky or destructive behavior.

---

## Frontmatter

The following is shown inside a code block so this preview document itself can still have normal content above it:

```yaml
---
title: Markdown Preview
description: Markdown renderer stress test
author: Test User
tags:
  - markdown
  - preview
  - stress-test
draft: false
---
```

---

## Component-Like Syntax

```jsx
<Card>
  <CardHeader>
    <CardTitle>Preview Component</CardTitle>
  </CardHeader>

  <CardContent>
    Markdown renderers may treat this differently depending on MDX support.
  </CardContent>
</Card>
```

Potential MDX outside a code block:

<MyComponent foo="bar" count={42} />

---

## Comments

<!-- This comment should normally not appear in rendered Markdown. -->

Visible text before <!-- inline comment --> visible text after.

---

## Entities

&amp;

&lt;

&gt;

&quot;

&apos;

&nbsp;

&copy;

&mdash;

---

## Formatting Edge Cases

**bold with punctuation!**

*italic with punctuation?*

~~strike with punctuation.~~

(**bold inside parentheses**)

[*italic link*](https://example.com)

**[bold link](https://example.com)**

~~[struck link](https://example.com)~~

`code_with_underscores`

snake_case_should_not_accidentally_be_italic

word*middle*word

word_middle_word

---

## List + Paragraph + Code Stress Test

1. First item

   This is a paragraph belonging to the first item.

   ```js
   console.log("Nested fenced code");
   ```

   > Nested blockquote.

   - Nested unordered item
   - Another nested item

2. Second item

   | Key | Value |
   | --- | --- |
   | foo | bar |
   | baz | qux |

3. Third item

---

## Deep Nesting

- Level 1
  - Level 2
    - Level 3
      - Level 4
        - Level 5
          - Level 6
            - Level 7
              - Level 8

---

## Rendering Boundaries

Text immediately before rule.
---
Text immediately after rule.

**Bold immediately followed by italic:***italic*

`code`**bold***italic*~~strike~~

---

## Final Kitchen Sink

> # Everything Everywhere
>
> Markdown can contain **strong text**, *emphasis*, ~~deletions~~, `code`, [links](https://example.com), and images.
>
> - [x] Lists
> - [x] Tasks
> - [x] Nesting
>
> | Feature | Status |
> | :--- | :---: |
> | Markdown | ✅ |
> | Stress | 🔥 |
> | Preview | 🚀 |
>
> ```rust
> fn main() {
>     println!("If this renders correctly, we're doing pretty well.");
> }
> ```
>
>> Nested blockquote.
>>
>>> And one more level.

---

# End

If you can read this, the Markdown preview survived the stress test. 🎉