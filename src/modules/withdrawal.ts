import { MsgRebalanceWithdrawal, MsgRetryTicket, MsgWithdraw } from "@carbon-sdk/codec/Switcheo/carbon/withdrawal/tx";
import { CarbonTx } from "@carbon-sdk/util";
import BigNumber from "bignumber.js";
import Long from "long";

import BaseModule from "./base";

// The sunset withdrawal system: a user's USD paper balance leaves through an exit.
// Queries are on sdk.query.withdrawal (record, quote, tickets, ticketByPacket, params, coverage).
export class WithdrawalModule extends BaseModule {
  // usd is in 18 decimals, at most the live balance; recipient is the address on the exit's chain
  public async withdraw(params: WithdrawalModule.WithdrawParams, opts?: CarbonTx.SignTxOpts) {
    const wallet = this.getWallet();

    const value = MsgWithdraw.fromPartial({
      sender: wallet.bech32Address,
      usd: params.usd.dp(0, BigNumber.ROUND_FLOOR).toString(10),
      recipient: params.recipient,
    });

    return await wallet.sendTx(
      {
        typeUrl: CarbonTx.Types.MsgWithdrawalWithdraw,
        value,
      },
      opts
    );
  }

  // A listed team wallet draws amount of denom, in base units, from the broker to recipient. A brdg/ denom goes over
  // the bridge connection that maps it. An ibc/ denom goes over ICS-20 back across the first hop of its trace, so
  // recipient is an address on that chain; a timeout or error ack refunds the ticket (status REFUNDED).
  public async rebalanceWithdrawal(params: WithdrawalModule.RebalanceWithdrawalParams, opts?: CarbonTx.SignTxOpts) {
    const wallet = this.getWallet();

    // account stays empty, so the sender's balance pays; the admin policy draws a protocol record by group proposal
    const value = MsgRebalanceWithdrawal.fromPartial({
      sender: wallet.bech32Address,
      denom: params.denom,
      amount: params.amount.dp(0, BigNumber.ROUND_FLOOR).toString(10),
      recipient: params.recipient,
      account: "",
    });

    return await wallet.sendTx(
      {
        typeUrl: CarbonTx.Types.MsgRebalanceWithdrawal,
        value,
      },
      opts
    );
  }

  // retries a reverted ticket; an empty recipient keeps the ticket's
  public async retryTicket(params: WithdrawalModule.RetryTicketParams, opts?: CarbonTx.SignTxOpts) {
    const wallet = this.getWallet();

    const value = MsgRetryTicket.fromPartial({
      sender: wallet.bech32Address,
      ticketId: Long.fromString(params.ticketId.toString()),
      recipient: params.recipient ?? "",
    });

    return await wallet.sendTx(
      {
        typeUrl: CarbonTx.Types.MsgRetryTicket,
        value,
      },
      opts
    );
  }
}

export namespace WithdrawalModule {
  export interface WithdrawParams {
    usd: BigNumber;
    recipient: string;
  }
  export interface RebalanceWithdrawalParams {
    denom: string;
    amount: BigNumber;
    recipient: string;
  }
  export interface RetryTicketParams {
    ticketId: Long | number | string;
    recipient?: string;
  }
}
