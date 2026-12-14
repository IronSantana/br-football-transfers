import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// The dependency rule: inner layers never import outer ones.
// domain <- application <- infrastructure <- main (composition) <- app/presentation
const restrict = (patterns, message) => ({
  "no-restricted-imports": ["error", { patterns: [{ group: patterns, message }] }],
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/modules/*/domain/**"],
    rules: restrict(
      ["@/modules/*/application/**", "@/modules/*/infrastructure/**", "@/shared/**", "@/main/**", "@/presentation/**", "next", "next/**", "react", "pg"],
      "The domain layer has no dependencies outside the domain.",
    ),
  },
  {
    files: ["src/modules/*/application/**", "src/shared/application/**"],
    rules: restrict(
      ["@/modules/*/infrastructure/**", "@/shared/infrastructure/**", "@/main/**", "@/presentation/**", "next", "next/**", "react", "pg"],
      "The application layer depends only on the domain and on ports.",
    ),
  },
  {
    files: ["src/modules/*/infrastructure/**", "src/shared/infrastructure/**"],
    rules: restrict(
      ["@/main/**", "@/presentation/**", "@/app/**", "next", "next/**", "react"],
      "Adapters do not depend on the web layer or the composition root.",
    ),
  },
  {
    files: ["src/app/**", "src/presentation/**"],
    rules: restrict(
      ["@/modules/*/infrastructure/**", "@/shared/infrastructure/**"],
      "The web layer uses use cases from @/main/web, not adapters.",
    ),
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
