import {Alert, Button, Card, Input, QRCode, Spin, Typography} from "antd";
import React, {useEffect, useState} from "react";
import {useNavigate} from "react-router";
import {useService} from "@moln/react-ioc";
import {AxiosInstance} from "axios";

const {Paragraph, Text} = Typography;

const TotpSetup = () => {
    const http = useService<AxiosInstance>('request')
    const navigate = useNavigate()
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [secret, setSecret] = useState('')
    const [otpauthUrl, setOtpauthUrl] = useState('')
    const [code, setCode] = useState('')
    const [error, setError] = useState<string>()

    useEffect(() => {
        (async () => {
            try {
                const {data} = await http.post('/auth/totp-setup')
                setSecret(data.secret)
                setOtpauthUrl(data.otpauth_url)
            } catch (e: any) {
                setError(e.response?.data?.message || e.response?.data?.detail || '无法开始绑定，请重新登录')
            } finally {
                setLoading(false)
            }
        })()
    }, [])

    const confirm = async (value = code) => {
        if (value.length !== 6) {
            return
        }
        try {
            setSubmitting(true)
            setError(undefined)
            await http.post('/auth/totp-confirm', {code: value})
            navigate('/')
        } catch (e: any) {
            setError(e.response?.data?.message || e.response?.data?.detail || '验证码错误')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div style={{minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f5f5'}}>
            <Card title="绑定两步验证" style={{width: 420}}>
                {loading ? <Spin /> : (
                    <>
                        {error && <Alert type="error" showIcon message={error} style={{marginBottom: 16}} />}
                        {otpauthUrl && (
                            <>
                                <Paragraph>请使用验证器扫描二维码，或手动输入密钥。</Paragraph>
                                <div style={{textAlign: 'center', marginBottom: 16}}>
                                    <QRCode value={otpauthUrl} />
                                </div>
                                <Paragraph>
                                    密钥：<Text copyable>{secret}</Text>
                                </Paragraph>
                                <Paragraph>输入验证器中的 6 位验证码完成绑定</Paragraph>
                                <Input.OTP
                                    length={6}
                                    value={code}
                                    onChange={(value) => {
                                        setCode(value)
                                        if (value.length === 6) {
                                            confirm(value)
                                        }
                                    }}
                                />
                                <Paragraph type="secondary" style={{marginTop: 16}}>验证器丢失请联系管理员</Paragraph>
                                <Button
                                    type="primary"
                                    block
                                    loading={submitting}
                                    disabled={code.length !== 6}
                                    onClick={() => confirm()}
                                    style={{marginTop: 16}}
                                >
                                    确认绑定
                                </Button>
                            </>
                        )}
                        {!otpauthUrl && (
                            <Button type="link" onClick={() => navigate('/login')}>返回登录</Button>
                        )}
                    </>
                )}
            </Card>
        </div>
    )
}

export default TotpSetup
