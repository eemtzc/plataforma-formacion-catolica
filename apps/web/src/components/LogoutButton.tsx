'use client'

import { Link, useConfig, useTranslation } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'
import React from 'react'

// Payload's default logout is a small icon at the bottom of the sidebar and is easy to miss.
// This one is a visible text link and uses the panel's own translation ("Log out" / "Cerrar sesión").
export default function LogoutButton() {
  const { t } = useTranslation()
  const { config } = useConfig()
  const href = formatAdminURL({
    adminRoute: config.routes.admin,
    path: config.admin.routes.logout,
  })

  return (
    <Link
      href={href}
      prefetch={false}
      style={{
        display: 'block',
        padding: '0.5rem 0.75rem',
        border: '1px solid currentColor',
        borderRadius: '4px',
        fontWeight: 600,
        textAlign: 'center',
        textDecoration: 'none',
      }}
    >
      {t('authentication:logOut')}
    </Link>
  )
}
