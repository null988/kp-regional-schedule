import js from "@eslint/js";
import hooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", ".yarn"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ["**/*.{tsx,ts}"], ...hooks.configs.flat.recommended },
);
