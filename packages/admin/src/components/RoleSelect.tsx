import React, {ComponentProps, FC, ReactNode, useEffect, useMemo} from "react";
import {Select, Spin} from "antd";
import {IRole} from "../interfaces";
import {useService} from "@moln/react-ioc";
import {Resources} from "@moln/data-source";
import {Observer} from "mobx-react-lite";
import debounce from "lodash/debounce";

const {Option} = Select;
const isArray = Array.isArray;

type SelectProps = ComponentProps<typeof Select>;
type ValueType = IRole | string | number;

interface Props extends Omit<SelectProps, 'value'> {
    dataFilter?: (data: IRole) => boolean,
    value?: ValueType | ValueType[],
    valueObj?: boolean,
    renderItem?: (item: IRole) => ReactNode
}


const RoleSelect: FC<Props> = (
    {
        dataFilter,
        valueObj = false,
        value,
        onChange,
        renderItem = (item) => <Option key={item.id} value={item.id}>{item.name}</Option>,
        ...props
    }
) => {

    const resources = useService(Resources);
    const roles = useMemo(() => resources.createDataSource<IRole>('admin/roles', {paginator: false}), [])
    const toId = (item: ValueType) => (item && typeof item === 'object' ? item.id : item)
    const scalarValue = value && (
        isArray(value) ? value.map(toId) : toId(value)
    ) as SelectProps['value']

    useEffect(() => {
        roles.fetchInit()
    }, [])

    const debounceFetcher = useMemo(() => debounce((value: string) => {
        roles.setFilters({field: 'name', operator: 'contains', value})
        roles.fetch()
    }, 800), []);

    return (
        <Observer>{() => {
            const options = (dataFilter ? roles.data.filter(dataFilter) : roles.data)
                .map(renderItem);

            return (
                <Select
                    {...props}
                    mode="multiple"
                    allowClear
                    placeholder="选择角色"
                    filterOption={false}
                    onSearch={debounceFetcher}
                    notFoundContent={roles.loading ? <Spin size="small" /> : null}
                    value={scalarValue}
                    onChange={(next, option) => {
                        let resolved: any = next
                        if (valueObj) {
                            if (isArray(next)) {
                                resolved = next.map(val => roles.get(val as number))
                            } else {
                                resolved = roles.get(next as number)
                            }
                        }
                        onChange && onChange(resolved, option)
                    }}
                >
                    {options}
                </Select>
            )
        }}</Observer>
    )
}

export default RoleSelect