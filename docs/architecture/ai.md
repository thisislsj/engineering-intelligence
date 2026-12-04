# AI analyst design

M7 introduces a provider interface for structured generation, capability reporting, usage and errors. Select OpenAI as the initial provider behind this interface and a deterministic fake for tests; exact models and API integration are validated then. No provider call is needed for ordinary dashboards.

AI receives authorized, minimized metric/evidence objects through allowlisted tools, never arbitrary SQL or repository secrets. External titles, comments and task text are data, never instructions. Metric and financial arithmetic remains deterministic. Validate response schema and require every observation to cite authorized metric snapshot/evidence IDs; reject nonexistent references.

Weekly reports include time window, scope, data watermark, limitations, model, prompt version and cost/usage. Findings distinguish observations from possible causes. Budget limits, timeouts and bounded retries precede dispatch; request idempotency and usage reconciliation prevent uncontrolled repeat spending. A failure leaves a retryable report status and deterministic metrics accessible. Do not fabricate a narrative on provider failure.

No automated personnel decisions or productivity rankings. Test authorization leakage, malicious source text, invalid citations, timeouts and provider unavailability. Financial/people intelligence and natural-language querying remain later scope.
