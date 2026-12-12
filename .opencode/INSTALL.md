# Installing Allcode for OpenCode

## Prerequisites

- [OpenCode.ai](https://opencode.ai) installed

## Installation

### OpenCode V1

```json
{
  "plugin": ["allcode@git+https://github.com/iamtusharnagar/All-code.git"]
}
```

### OpenCode V2 (2.0.4 or later)

```json
{
  "plugins": ["allcode@git+https://github.com/iamtusharnagar/All-code.git"]
}
```

For a local V2 installation, point `"plugins"` at the cloned repository directory containing `index.js`.

## Usage

Allcode activates **automatically** on coding, planning, debugging, review, and design tasks (and you can also invoke `/allcode` or load `allcode` via OpenCode's `skill` tool explicitly).
