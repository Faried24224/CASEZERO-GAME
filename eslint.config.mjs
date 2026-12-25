import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules'

const eslintConfig = [
  {
    ignores: [
      'dist/**/*',
      '.next/**/*',
      'node_modules/**/*',
      'public/**/*',
      'src/**/*',
    ],
  },
  ...nextVitals,
  ...nextTs,
  {
    ...firebaseRulesPlugin.configs['flat/recommended'],
    files: ['**/*.rules'],
  },
]

export default eslintConfig
