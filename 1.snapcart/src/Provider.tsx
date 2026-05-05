'use client'
import { SessionProvider } from 'next-auth/react'
import React from 'react'

function Provider({children}:{children:React.ReactNode}) {
  return (
    <SessionProvider 
      basePath="/api/auth"
      refetchInterval={5 * 60}
      refetchOnWindowFocus={true}
      refetchOnReconnect={true}
    >
        {children}
    </SessionProvider>
  )
}

export default Provider
