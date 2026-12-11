import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

/**
 * Allcode Pi extension entrypoint.
 *
 * Skills are discovered via package.json's `pi.skills` (`./skills`), exposing
 * only `/skill:allcode` for explicit manual invocation without injecting
 * always-on session bootstrap prompts.
 */
export default function allcodePiExtension(_pi: ExtensionAPI) {
	// Intentional no-op: manual /allcode invocation only.
}
