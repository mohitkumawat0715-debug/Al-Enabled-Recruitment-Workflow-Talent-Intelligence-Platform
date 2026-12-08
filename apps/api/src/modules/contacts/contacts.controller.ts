import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
} from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ContactsService } from './contacts.service';
import { CreateContactDto } from './dto/create-contact.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Post('contacts')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateContactDto) {
    return this.contactsService.create(user.id, dto);
  }

  @Get('contacts')
  findAll(@CurrentUser() user: AuthUser) {
    return this.contactsService.findAllForUser(user.id);
  }

  @Get('applications/:id/contacts')
  findAllByApplication(
    @CurrentUser() user: AuthUser,
    @Param('id') applicationId: string,
  ) {
    return this.contactsService.findAllForApplication(user.id, applicationId);
  }

  @Delete('contacts/:id')
  remove(@CurrentUser() user: AuthUser, @Param('id') contactId: string) {
    return this.contactsService.remove(user.id, contactId);
  }
}
