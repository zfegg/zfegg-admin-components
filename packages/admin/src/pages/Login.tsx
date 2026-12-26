import {ComponentProps, FC} from "react";
import {Login as AppLogin} from '@zfegg/admin-layout';
import {useService} from "@moln/react-ioc";
import {AxiosInstance} from "axios";


const Login: FC<ComponentProps<typeof AppLogin>> = (props) => {

    const http = useService<AxiosInstance>('request')

    return (
        <AppLogin
            onSubmit={async (data) => (await http.post('/auth/login', data)).data}
            onTotpSubmit={async (code) => {
                await http.post('/auth/totp', {code})
            }}
            {...props}
        />
    )
}

export default Login
