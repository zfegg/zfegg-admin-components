import type {ComponentType} from 'react';
import type {HeaderProps, MenuDataItem, ProLayoutProps} from '@ant-design/pro-components';
import type {DataRouter, LoaderFunctionArgs, RouteObject} from "react-router";
import {MenuProps} from "antd";
import {DependencyContainerInterface} from "@moln/dependency-container";

export type HeaderViewProps = HeaderProps;

export interface AvatarDropdownProps {
    menuItems?: MenuProps['items']
    git?: {
        tag: string,
        hash: string
    }
}

export interface IConfigProvider {
    headerRightComponents?: (ComponentType<HeaderViewProps> & {
        index?: number;
    })[];
    headerComponents?: (ComponentType<HeaderViewProps> & { index?: number })[];
    // routeWrappers?: Parameters<typeof renderRoutes>[0];
    redirectLogin?: (router: DataRouter) => void;
    avatarDropdownProps?: AvatarDropdownProps
    layoutProps?: ProLayoutProps
}

export type RouteConfig = RouteObject & Omit<MenuDataItem, 'children'> & {
    children?: RouteConfig[]
    priority?: number; // 路由执行优先级排序
    authorization?: boolean
}

export interface RouteConfigItem extends Omit<RouteConfig, 'children'> {
    children?: RouteConfigMap

    /**
     * @deprecated Using Component instead
     */
    component?: ComponentType<any>
}

export type RouteConfigMap = Record<string, RouteConfigItem>;

export interface LoaderArgs extends Omit<LoaderFunctionArgs, "context"> {
    context: DependencyContainerInterface
}

export type LoaderReturn<T extends (...args: any) => any> = Awaited<ReturnType<T>>

export interface User {
    real_name: string;
    avatar: string | null;
    admin: boolean;
    menus: string[];
    [key: string]: any;
}
export interface AuthenticationInterface<U extends User> {
    user: U | undefined | null;
    fetchUser(): Promise<U>;
    destroy(): Promise<any>;
    hasPermission(name: string): boolean
}
