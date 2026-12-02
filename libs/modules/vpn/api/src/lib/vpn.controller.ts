import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
  DeviceAuthService,
  Public,
  ServerActions,
  ZodValidationPipe,
} from '@pd/api-core';
import {
  VpnDevice,
  VpnDeviceInput,
  vpnDeviceInputSchema,
  VpnDeviceUpdate,
  vpnDeviceUpdateSchema,
  vpnDaysQuerySchema,
  VpnPhoneCheck,
  vpnPhoneCheckSchema,
  VpnSwitch,
  VpnSwitchResult,
  vpnSwitchSchema,
  VpnWarpDomains,
  vpnWarpDomainsSchema,
} from '@pd/contracts';
import {VpnServerService} from './vpn-server.service';
import {VPN_ACTIONS} from './vpn.server-actions';
import {VpnService} from './vpn.service';

@Controller('vpn')
export class VpnController {
  constructor(
    private readonly vpn: VpnService,
    private readonly actions: ServerActions,
    private readonly server: VpnServerService,
    private readonly devices: DeviceAuthService,
  ) {}

  /** The phone's answer to "is your VPN on?", with its device token (VpnServerService.askPhone). */
  @Public()
  @Post('devices/check')
  @HttpCode(204)
  async phoneCheck(
    @Headers('authorization') authorization: string | undefined,
    @Body(new ZodValidationPipe(vpnPhoneCheckSchema)) body: VpnPhoneCheck,
  ): Promise<void> {
    await this.server.phoneAnswered(
      await this.devices.authenticate(authorization),
      body,
    );
  }

  @Get()
  status(@CurrentUser() user: AuthUser) {
    return this.vpn.status(user.id);
  }

  @Get('days')
  days(
    @CurrentUser() user: AuthUser,
    @Query('days', new ZodValidationPipe(vpnDaysQuerySchema)) days: number,
  ) {
    return this.vpn.days(user.id, days);
  }

  /** The device's keys: only for its owner, shown as a QR code or saved as a file. */
  @Get('devices/:id/config')
  config(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.vpn.deviceConfig(user.id, id);
  }

  @Post('devices')
  add(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(vpnDeviceInputSchema)) input: VpnDeviceInput,
  ) {
    return this.actions.run<VpnDevice>(user.id, VPN_ACTIONS.add, input);
  }

  @Patch('devices/:id')
  @HttpCode(204)
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(vpnDeviceUpdateSchema)) input: VpnDeviceUpdate,
  ) {
    await this.actions.run(user.id, VPN_ACTIONS.update, {...input, id});
  }

  /** The VPN of that device on or off, from any page (or the assistant). */
  @Post('devices/:id/switch')
  @HttpCode(200)
  switch(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(vpnSwitchSchema)) input: VpnSwitch,
  ) {
    return this.actions.run<VpnSwitchResult>(user.id, VPN_ACTIONS.switch, {
      ...input,
      id,
    });
  }

  /** The sites that leave through Cloudflare WARP, the whole list; returns it as saved. */
  @Put('warp/domains')
  warpDomains(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(vpnWarpDomainsSchema)) input: VpnWarpDomains,
  ) {
    return this.actions.run<string[]>(user.id, VPN_ACTIONS.warpDomains, input);
  }

  @Delete('devices/:id')
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.actions.run(user.id, VPN_ACTIONS.remove, {id});
  }
}
