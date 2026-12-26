import React, {useEffect, useState} from 'react';
import {Alert, App, Button, Card, Form, Input, Modal, QRCode, Space, Typography} from 'antd';
import {PageContainer} from '@ant-design/pro-components';
import {UserProfile} from "../../interfaces";
import {useService} from "@moln/react-ioc";
import ProfileService from "../../services/ProfileService";
import {AvatarUpload} from "@zfegg/admin-data-source-components";

const {Paragraph, Text} = Typography;

const layout = {
    labelCol: {span: 8},
    wrapperCol: {span: 16},
    style: {
        maxWidth: 600,
    },
};


function Settings() {

    const {notification} = App.useApp()
    const [loading, setLoading] = useState(false)
    const profileService = useService(ProfileService)
    const [user, setUser] = useState<UserProfile>();
    const [bindOpen, setBindOpen] = useState(false)
    const [unbindOpen, setUnbindOpen] = useState(false)
    const [bindLoading, setBindLoading] = useState(false)
    const [unbindLoading, setUnbindLoading] = useState(false)
    const [secret, setSecret] = useState('')
    const [otpauthUrl, setOtpauthUrl] = useState('')
    const [bindCode, setBindCode] = useState('')
    const [disableForm] = Form.useForm()

    const reload = async () => {
        setUser(await profileService.fetchUserProfile());
    }

    const onFinish = async (values: Record<string, string>) => {
        setLoading(true)
        try {
            const user = await profileService.update(values)
            setUser(user)
            notification.success({
                message: "修改成功"
            })
        } finally {
            setLoading(false)
        }
    };
    useEffect(() => {
        reload();
    }, []);

    const startBind = async () => {
        const data = await profileService.setupTotp()
        setSecret(data.secret)
        setOtpauthUrl(data.otpauth_url)
        setBindCode('')
        setBindOpen(true)
    }

    const confirmBind = async (code = bindCode) => {
        if (code.length !== 6) {
            return
        }
        setBindLoading(true)
        try {
            await profileService.confirmTotp(code)
            setBindOpen(false)
            notification.success({message: '两步验证已绑定'})
            await reload()
        } finally {
            setBindLoading(false)
        }
    }

    const disableTotp = async () => {
        const values = await disableForm.validateFields()
        setUnbindLoading(true)
        try {
            await profileService.disableTotp(values.password, values.code)
            disableForm.resetFields()
            setUnbindOpen(false)
            notification.success({message: '两步验证已解绑'})
            await reload()
        } finally {
            setUnbindLoading(false)
        }
    }

    return (
        <PageContainer loading={!user}>
            <Card>
                <Alert message="部分基础信息限制管理员才能修改" type="warning" showIcon />
                <br />
                {user && (
                    <Form
                        {...layout}
                        initialValues={user}
                        name="nest-messages"
                        onFinish={onFinish}
                    >
                        <Form.Item name={'avatar'} label="头像">
                            <AvatarUpload />
                        </Form.Item>
                        <Form.Item label="用户名">
                            <Input disabled value={user.username} />
                        </Form.Item>
                        <Form.Item name={'real_name'} label="姓名">
                            <Input disabled />
                        </Form.Item>
                        <Form.Item name={'email'} label="Email" rules={[{type: 'email'}]}>
                            <Input disabled />
                        </Form.Item>
                        <Form.Item wrapperCol={{...layout.wrapperCol, offset: 8}}>
                            <Button loading={loading} type="primary" htmlType="submit">
                                提交
                            </Button>
                        </Form.Item>
                    </Form>
                )}
            </Card>
            {user && (
                <Card title="两步验证" style={{marginTop: 16, maxWidth: 600}}>
                    <Paragraph>
                        当前状态：{user.totp_enabled ? '已绑定' : '未绑定'}
                    </Paragraph>
                    {!user.totp_enabled && (
                        <Button type="primary" onClick={startBind}>绑定验证器</Button>
                    )}
                    {user.totp_enabled && !user.totp_required && (
                        <Button danger onClick={() => {
                            disableForm.resetFields()
                            setUnbindOpen(true)
                        }}>解绑两步验证</Button>
                    )}
                    {user.totp_enabled && user.totp_required && (
                        <Alert type="info" showIcon message="系统要求必须启用两步验证，如需重置请联系管理员" />
                    )}
                </Card>
            )}
            <Modal
                title="绑定两步验证"
                open={bindOpen}
                onCancel={() => setBindOpen(false)}
                onOk={() => confirmBind()}
                confirmLoading={bindLoading}
                okText="确认绑定"
                okButtonProps={{disabled: bindCode.length !== 6}}
                destroyOnHidden
            >
                <Space direction="vertical" style={{width: '100%'}}>
                    <Paragraph>请使用验证器扫描二维码，或手动输入密钥。</Paragraph>
                    {otpauthUrl && <QRCode value={otpauthUrl} />}
                    <Paragraph>密钥：<Text copyable>{secret}</Text></Paragraph>
                    <Input.OTP
                        length={6}
                        value={bindCode}
                        onChange={(value) => {
                            setBindCode(value)
                            if (value.length === 6) {
                                confirmBind(value)
                            }
                        }}
                    />
                    <Paragraph type="secondary">验证器丢失请联系管理员</Paragraph>
                </Space>
            </Modal>
            <Modal
                title="解绑两步验证"
                open={unbindOpen}
                onCancel={() => setUnbindOpen(false)}
                onOk={disableTotp}
                confirmLoading={unbindLoading}
                okText="确认解绑"
                okButtonProps={{danger: true}}
                destroyOnHidden
            >
                <Form form={disableForm} layout="vertical">
                    <Form.Item name="password" label="当前密码" rules={[{required: true, message: '请输入密码'}]}>
                        <Input.Password />
                    </Form.Item>
                    <Form.Item name="code" label="验证码" rules={[{required: true, len: 6, message: '请输入 6 位验证码'}]}>
                        <Input.OTP length={6} />
                    </Form.Item>
                    <Paragraph type="secondary">验证器丢失请联系管理员</Paragraph>
                </Form>
            </Modal>
        </PageContainer>
    );
}

export default Settings;
