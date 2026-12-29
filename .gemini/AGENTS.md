# Global Engineering Guardrails
- Never modify production source files during test-baseline tasks; only create or edit test files and test configs.
- Avoid `any` in TypeScript; use strict types or `unknown` with type guards.
- Run the workspace test suite and linter before concluding any task.
- Never bypass linters or disable failing assertions to get a green build.
