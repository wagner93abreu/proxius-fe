import React from "react";
import styled from "styled-components";
import PastasCliente from "../PastasCliente";
import SenhasCliente from "../SenhasCliente";

const Linha = styled.div`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    width: 100%;
    min-width: 0;
`;

interface ArquivosSenhasClienteProps {
    linkCliente?: string | null;
    cliforId?: string | number | null;
    sharePointEmbeddedEnabled?: boolean;
}

export default function ArquivosSenhasCliente(props: ArquivosSenhasClienteProps) {
    return (
        <Linha>
            <PastasCliente {...props} />
            <SenhasCliente cliforId={props.cliforId} />
        </Linha>
    );
}
