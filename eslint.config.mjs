import tseslint from "typescript-eslint";
export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/.next/**", "**/next-env.d.ts"] },
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: [
      "apps/web/app/admin/**/*.{ts,tsx}",
      "apps/web/app/api/**/*.ts",
      "apps/web/app/portal/**/*.tsx",
      "apps/web/app/components/**/*.tsx",
      "apps/web/app/public-extras.tsx",
      "apps/web/app/public-content.ts",
      "apps/web/app/page.tsx",
      "apps/web/app/cinematic-hero.tsx",
      "apps/web/lib/admin-server.ts",
      "apps/web/lib/customer-server.ts",
      "apps/web/lib/leo-world.ts",
      "packages/domain/src/**/*.ts",
    ],
  })),
  {
    files: [
      "apps/web/app/admin/**/*.{ts,tsx}",
      "apps/web/app/api/**/*.ts",
      "apps/web/app/portal/**/*.tsx",
      "apps/web/app/components/**/*.tsx",
      "apps/web/app/public-extras.tsx",
      "apps/web/app/public-content.ts",
      "apps/web/app/page.tsx",
      "apps/web/app/cinematic-hero.tsx",
      "apps/web/lib/admin-server.ts",
      "apps/web/lib/customer-server.ts",
      "apps/web/lib/leo-world.ts",
      "packages/domain/src/**/*.ts",
    ],
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_" },
      ],
    },
  },
);
