import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url))
});

const config = [
  ...compat.extends("next/core-web-vitals"),
  {
    ignores: [".next/**", ".next-dev/**", ".next-admin-audit/**", ".open-next/**", ".wrangler/**", "node_modules/**", "public/**"]
  }
];

export default config;
