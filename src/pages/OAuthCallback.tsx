import { useEffect, useState } from 'react'

export function OAuthCallback() {
  const [status, setStatus] = useState('正在处理登录...')

  useEffect(() => {
    async function handleCallback() {
      const params = new URLSearchParams(window.location.search)
      const code = params.get('code')
      const error = params.get('error')

      if (error || !code) {
        setStatus('登录失败: ' + (error || '缺少授权码'))
        return
      }

      try {
        // 通过后端 API 交换 code 获取用户信息
        const res = await fetch(
          'http://192.168.101.69:8000/api/auth/oauth/login?code=' + code +
          '&client_id=azkpop&redirect_uri=' + encodeURIComponent(window.location.origin + '/oauth/callback')
        )
        const data = await res.json()

        if (data.success && data.user) {
          // 保存用户信息到 localStorage
          localStorage.setItem('azkpop_token', data.token)
          localStorage.setItem('azkpop_user', JSON.stringify(data.user))
          setStatus('登录成功！正在跳转...')
          window.location.href = '/'
        } else {
          setStatus('登录失败: ' + (data.message || '未知错误'))
        }
      } catch (e) {
        setStatus('网络错误，无法完成登录')
      }
    }

    handleCallback()
  }, [])

  return (
    <div style={{
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      height: '100vh', fontFamily: 'system-ui', fontSize: '18px'
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔐</div>
        <div>{status}</div>
      </div>
    </div>
  )
}
