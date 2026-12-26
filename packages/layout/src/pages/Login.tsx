import {LockTwoTone, LoginOutlined, UserOutlined,} from '@ant-design/icons';
import {Alert, Button, Form, Input, Modal} from 'antd';
import React, {FC, PropsWithChildren, ReactNode, useEffect, useState} from 'react';
import styles from './login.module.less';
import {useService} from "@moln/react-ioc";
import {useLocation, useNavigate} from "react-router";
import Authentication from "../services/Authentication";

export interface LoginResult {
    totp_required?: boolean
    totp_setup_required?: boolean
}

interface LoginFormProps {
    onSubmit: (values: Record<string, string>) => Promise<LoginResult | void>
    onTotpSubmit?: (code: string) => Promise<void>
}

const LoginMessage: FC<{content: string;}> = ({content}) => (
    <Form.Item>
        <Alert
            message={content}
            type="error"
            showIcon
        />
    </Form.Item>
);
const size = 'large'
const lostHint = '验证器丢失请联系管理员'

export const LoginForm: FC<PropsWithChildren<LoginFormProps>> = (
    {
        onSubmit,
        onTotpSubmit,
        children = (
            <>
                <Form.Item
                    name="account"
                    rules={[
                        {
                            required: true,
                            message: "请输入用户名或邮箱!",
                        },
                    ]}
                >
                    <Input
                        size={size}
                        prefix={<UserOutlined className={styles.prefixIcon} />}
                        placeholder={"用户名或邮箱"}
                        allowClear
                    />
                </Form.Item>
                <Form.Item
                    name="password"
                    rules={[
                        {
                            required: true,
                            message: "请输入密码!",
                        },
                    ]}
                >
                    <Input.Password
                        size={size}
                        prefix={<LockTwoTone className={styles.prefixIcon} />}
                        placeholder={"请输入密码"}
                        allowClear
                    />
                </Form.Item>
            </>
        )
    }) => {
    const location = useLocation()
    const navigate = useNavigate()
    const [errorMsg, setErrorMsg] = useState<string>();
    const [loading, setLoading] = useState(false)
    const [totpOpen, setTotpOpen] = useState(false)
    const [totpCode, setTotpCode] = useState('')
    const [totpError, setTotpError] = useState<string>()
    const [totpLoading, setTotpLoading] = useState(false)

    const redirectAfterLogin = () => {
        const query = new URLSearchParams(location.search);
        navigate(query.get('redirect') || '/')
    }

    const handleSubmit = async (data: {account: string, password: string}) => {
        try {
            setLoading(true)
            setErrorMsg(undefined)
            const result = await onSubmit(data)
            if (result?.totp_required) {
                setTotpCode('')
                setTotpError(undefined)
                setTotpOpen(true)
                return
            }
            if (result?.totp_setup_required) {
                navigate('/totp/setup')
                return
            }
            redirectAfterLogin()
        } catch (e: any) {
            const msg = e.response?.data?.message || `系统错误!!`;
            setErrorMsg(`错误(${e.response?.status || '0'}): ${msg}`);
        } finally {
            setLoading(false)
        }
    };

    const submitTotp = async (code = totpCode) => {
        if (!onTotpSubmit || code.length !== 6) {
            return
        }
        try {
            setTotpLoading(true)
            setTotpError(undefined)
            await onTotpSubmit(code)
            setTotpOpen(false)
            redirectAfterLogin()
        } catch (e: any) {
            const msg = e.response?.data?.message || e.response?.data?.detail || '验证码错误'
            setTotpError(msg)
        } finally {
            setTotpLoading(false)
        }
    }

    return (
        <div className={styles.main}>
            <Form onFinish={handleSubmit}>
                {errorMsg && <LoginMessage content={errorMsg} />}
                {children}
                <Form.Item>
                    <Button
                        loading={loading}
                        type={"primary"}
                        htmlType={"submit"}
                        block
                        size={size}
                        icon={<LoginOutlined />}
                    >登录</Button>
                </Form.Item>
            </Form>
            <Modal
                title="两步验证"
                open={totpOpen}
                onCancel={() => setTotpOpen(false)}
                onOk={() => submitTotp()}
                confirmLoading={totpLoading}
                okText="验证"
                destroyOnHidden
            >
                <p>请输入验证器中的 6 位验证码</p>
                <Input.OTP
                    length={6}
                    value={totpCode}
                    onChange={(value) => {
                        setTotpCode(value)
                        if (value.length === 6) {
                            submitTotp(value)
                        }
                    }}
                />
                {totpError && <Alert style={{marginTop: 16}} type="error" showIcon message={totpError} />}
                <p style={{marginTop: 16, color: 'rgba(0,0,0,0.45)'}}>{lostHint}</p>
            </Modal>
        </div>
    );
};

export const useClearClientState = (title: string) => {

    const auth = useService(Authentication)

    useEffect(() => {
        document.title = `登录 - ${title}`
        if (auth.user) {
            (async () => {
                await auth.destroy()
                window.location.reload() // Clear client state
            })()
        } else if (auth.user === null) {
            window.location.reload()
        }
    }, [])
}

export interface LoginProps {
    onSubmit?: LoginFormProps['onSubmit']
    onTotpSubmit?: LoginFormProps['onTotpSubmit']
    title?: string
    header?: ReactNode
}
const Login: FC<PropsWithChildren<LoginProps>> = (
    {
        onSubmit = () => Promise.resolve(),
        onTotpSubmit,
        title = "管理后台",
        header = (
            <div className={styles.top}>
                <div className={styles.header}>
                    <span className={styles.title}>{title}</span>
                </div>
            </div>
        ),
        children,
    }
) => {

    useClearClientState(title)

    return (
        <div className={styles.container}>
            <div className={styles.content}>
                {header}
                <LoginForm onSubmit={onSubmit} onTotpSubmit={onTotpSubmit}>{children}</LoginForm>
            </div>
        </div>
    );
};

export default Login;
