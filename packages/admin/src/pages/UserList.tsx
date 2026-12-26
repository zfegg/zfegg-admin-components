import {Button, Card, Form, Input, Popconfirm, Select, Table, TableColumnsType} from "antd";
import React, {ComponentProps, FC, useState} from "react";
import {EditOutlined, PlusOutlined} from "@ant-design/icons";
import {useService} from "@moln/react-ioc";
import {IDataSource} from "@moln/data-source";
import {
    filterSchemaByProperties,
    FormDrawer,
    ProColumnType,
    ProTable,
    useDataSource,
    valueEnumToOptions,
} from "@zfegg/admin-data-source-components";
import {PageContainer} from "@ant-design/pro-components";
import {observer} from "mobx-react-lite";
import RoleTag from "../components/RoleTag";
import {Binding, IConfigProvider, IUser} from "../interfaces";
import RoleSelect from "../components/RoleSelect";
import {addUserSchema, CONFIG_KEY, Status, STATUS_TEXT} from "../constants";
import {useRequest} from "ahooks";
import {AxiosInstance} from "axios";

const EnableButton: FC<{ users: IDataSource<IUser>, row: IUser }> = observer(({users, row}) => {

    const [loading, setLoading] = useState(false)

    return <Button
        loading={loading}
        danger={row.status === Status.enabled}
        onClick={async () => {
            const u = users.get(row.id)!
            u.status = row.status === Status.disabled ? Status.enabled : Status.disabled
            setLoading(true)
            try {
                await users.sync()
            } catch (e) {
                users.cancelChanges()
                throw e
            } finally {
                setLoading(false)
            }
        }}
    >
        {row.status === Status.disabled ? '启用' : '禁用'}
    </Button>
})


const UnbindButton = ({users, row}: { users: IDataSource<IUser>, row: Binding & { user: IUser } }) => {
    const [loading, setLoading] = useState(false)

    return (
        <Button
            size={"small"}
            danger
            loading={loading}
            onClick={async () => {
                setLoading(true)
                try {
                    await users.dataProvider.update(
                        row.user.id,
                        {
                            bindings: row.user.bindings.filter(item => item.id !== row.id).map(item => item.id) as any
                        }
                    )
                    users.fetch()
                } finally {
                    setLoading(false)
                }
            }}
        >解绑</Button>
    )
};

const ClearTotpButton: FC<{users: IDataSource<IUser>, row: IUser}> = ({users, row}) => {
    const http = useService<AxiosInstance>('request')
    const [loading, setLoading] = useState(false)

    if (!row.totp_enabled) {
        return null
    }

    return (
        <Popconfirm
            title="清除该用户的两步验证？"
            onConfirm={async () => {
                setLoading(true)
                try {
                    await http.post(`/admin/users/${row.id}/totp-clear`)
                    await users.fetch()
                } finally {
                    setLoading(false)
                }
            }}
        >
            <Button loading={loading} danger>清除TOTP</Button>
        </Popconfirm>
    )
}

const roleIds = (roles: IUser['roles'] | number[] | undefined) =>
    (roles || []).map((role) => (typeof role === 'object' ? role.id : role))

const UserForm: FC<ComponentProps<typeof FormDrawer> & {fields: string[]}> = (props) => {
    const users = props.dataSource as IDataSource<IUser>
    const {fields, itemId} = props

    const {runAsync: queryExists, cancel} = useRequest(async (field: string, value: string) => {
        const result = await users.dataProvider.fetch({
            filter: {
                filters: [{
                    field,
                    operator: "eq",
                    value
                }]
            }
        })
        return result.data.some((row: IUser) => row.id !== itemId)
    }, {
        debounceWait: 300,
        manual: true
    });

    const uniqueRule = (field: string, message: string) => ({
        validator: async (_: unknown, value: string) => {
            if (!value) {
                return true
            }
            if (itemId && (users.get(itemId) as any)?.[field] === value) {
                return true
            }
            cancel()
            if (await queryExists(field, value)) {
                throw new Error(message)
            }
            return true
        }
    })

    const schema = itemId ? users.schema.schema : addUserSchema

    return (
        <FormDrawer
            {...props}
            schema={filterSchemaByProperties(schema, fields)}
            normalize={(obj) => {
                return {
                    ...obj,
                    roles: roleIds((obj as IUser).roles),
                    password: undefined,
                }
            }}
            denormalize={(values) => {
                const next = {...values} as IUser
                if (!next.password) {
                    delete next.password
                }
                if (!next.email) {
                    next.email = null
                }
                if (!next.mobile) {
                    next.mobile = null
                }
                next.roles = roleIds(next.roles) as any
                return next
            }}
            uiProps={{
                username: {
                    render: (props) => (
                        <Form.Item
                            {...props}
                            rules={[
                                ...props.rules,
                                uniqueRule('username', '用户名已被占用'),
                            ]}
                        >
                            <Input />
                        </Form.Item>
                    )
                },
                email: {
                    render: (props) => (
                        <Form.Item
                            {...props}
                            rules={[
                                ...props.rules,
                                {type: "email"},
                                uniqueRule('email', '邮箱已被注册'),
                            ]}
                            normalize={(value) => value ? value : null}
                        >
                            <Input type={"email"} />
                        </Form.Item>
                    )
                },
                mobile: {
                    render: (props) => (
                        <Form.Item
                            {...props}
                            rules={[
                                ...props.rules,
                                uniqueRule('mobile', '手机号已被占用'),
                            ]}
                            normalize={(value) => value ? value : null}
                        >
                            <Input />
                        </Form.Item>
                    )
                },
                password: {
                    component: <Input.Password placeholder={itemId ? '留空表示不修改' : undefined} />,
                },
                status: {
                    component: <Select options={valueEnumToOptions(STATUS_TEXT)}/>,
                },
                roles: {
                    render: (props) => (
                        <Form.Item {...props}>
                            <RoleSelect />
                        </Form.Item>
                    )
                }
            }}
        />
    )
}

export default () => {

    const assignRoleDisabled = useService<Record<string, IConfigProvider>>('config')[CONFIG_KEY].assignRoleDisabled
    const users = useDataSource<IUser>('admin/users')
    const [visible, setVisible] = useState(false);
    const [itemId, setItemId] = useState<number>();
    const columns: ProColumnType<IUser>[] = [
        {
            dataIndex: 'id',
            width: 48,
            title: '#',
        },
        {
            title: '用户名',
            filterable: true,
            dataIndex: 'username',
        },
        {
            title: '邮箱',
            filterable: true,
            dataIndex: 'email',
        },
        {
            title: '手机号',
            filterable: true,
            dataIndex: 'mobile',
        },
        {
            dataIndex: 'real_name',
            filterable: {
                operators: ['contains', 'startswith', 'eq'],
            },
        },
        {
            dataIndex: 'roles',
            render: (_, row) => <RoleTag roles={row.roles}/>
        },
        {
            dataIndex: 'admin',
            filterable: true,
            valueEnum: new Map([
                [true, '是'],
                [false, '否'],
            ]) as any,
        },
        {
            dataIndex: 'status',
            filterable: true,
            valueEnum: STATUS_TEXT,
        },
        {
            dataIndex: 'totp_enabled',
            title: '两步验证',
            valueEnum: new Map([
                [true, '已绑定'],
                [false, '未绑定'],
            ]) as any,
        },
        {
            dataIndex: 'last_login_at',
            valueType: 'dateTime',
        },
        {
            dataIndex: 'last_login_ip',
        },
        {
            dataIndex: 'created_at',
            valueType: 'dateTime',
        },
        {
            key: 'actions',
            title: '操作',
            valueType: 'option',
            render: (__, row) => [
                <Button
                    key="editable"
                    icon={<EditOutlined/>}
                    onClick={() => {
                        setItemId(row.id);
                        setVisible(true)
                    }}
                    type={"primary"}
                >
                </Button>,
                <EnableButton key="disable" users={users} row={row}/>,
                <ClearTotpButton key="totp" users={users} row={row}/>,
            ],
        },
    ];

    const bindingColumns: TableColumnsType<Binding & {user: IUser}> = [
        {dataIndex: 'provider', title: '绑定', render: (_, row) => row.provider},
        {dataIndex: ['info', 'username'], title: '账号',},
        {dataIndex: 'created_at', title: '绑定时间'},
        {
            key: "actions",
            title: '操作',
            render: (_, row) => {
                return (<UnbindButton row={row} users={users} />)
            }
        }
    ]
    const fields = ['username', 'email', 'mobile', 'real_name', 'status', 'admin', 'password', 'roles'];

    // 禁用角色分配功能
    if (assignRoleDisabled) {
        fields.pop()
        const idx = columns.findIndex((c) => c.dataIndex === "roles");
        columns.splice(idx, 1)
    }

    return (
        <PageContainer extra={[
            <Button key="add" icon={<PlusOutlined/>}
                type="primary"
                onClick={() => {
                    setItemId(undefined)
                    setVisible(true)
                }}
            >
                新建
            </Button>,
        ]}>
            <ProTable
                columns={columns}
                dataSource={users}
                expandable={{
                    expandedRowRender: (row) => (
                        <Card size={"small"}>
                            <Table
                                columns={bindingColumns}
                                dataSource={row.bindings.map(item => ({...item, user: row}))}
                                pagination={false}
                                bordered
                                rowKey={'id'}
                                size={"small"}
                            />
                        </Card>
                    ),
                    rowExpandable: row => row.bindings.length > 0,
                }}
            />
            <UserForm
                visible={visible}
                itemId={itemId}
                onClose={() => setVisible(false)}
                dataSource={users as IDataSource}
                fields={fields}
            />
        </PageContainer>
    );
};
