export interface RoleCredentials {
  username: string
  password: string
}

export interface EvalCredentials {
  admin: RoleCredentials
  technician: RoleCredentials
  auditor: RoleCredentials
}

function readRequiredEnv(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". ` +
        'Set EVAL_ADMIN_USERNAME, EVAL_ADMIN_PASSWORD, ' +
        'EVAL_TECHNICIAN_USERNAME, EVAL_TECHNICIAN_PASSWORD, ' +
        'EVAL_AUDITOR_USERNAME, and EVAL_AUDITOR_PASSWORD before running Playwright E2E tests.'
    )
  }
  return value
}

export function getEvalCredentials(): EvalCredentials {
  return {
    admin: {
      username: readRequiredEnv('EVAL_ADMIN_USERNAME'),
      password: readRequiredEnv('EVAL_ADMIN_PASSWORD'),
    },
    technician: {
      username: readRequiredEnv('EVAL_TECHNICIAN_USERNAME'),
      password: readRequiredEnv('EVAL_TECHNICIAN_PASSWORD'),
    },
    auditor: {
      username: readRequiredEnv('EVAL_AUDITOR_USERNAME'),
      password: readRequiredEnv('EVAL_AUDITOR_PASSWORD'),
    },
  }
}

export function getAdminCredentials(): RoleCredentials {
  return {
    username: readRequiredEnv('EVAL_ADMIN_USERNAME'),
    password: readRequiredEnv('EVAL_ADMIN_PASSWORD'),
  }
}

export function getTechnicianCredentials(): RoleCredentials {
  return {
    username: readRequiredEnv('EVAL_TECHNICIAN_USERNAME'),
    password: readRequiredEnv('EVAL_TECHNICIAN_PASSWORD'),
  }
}

export function getAuditorCredentials(): RoleCredentials {
  return {
    username: readRequiredEnv('EVAL_AUDITOR_USERNAME'),
    password: readRequiredEnv('EVAL_AUDITOR_PASSWORD'),
  }
}

