export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      firms: {
        Row: {
          id: string;
          name: string;
          address: string | null;
          city: string | null;
          phone: string | null;
          email: string | null;
          licence_reference: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          address?: string | null;
          city?: string | null;
          phone?: string | null;
          email?: string | null;
          licence_reference?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          address?: string | null;
          city?: string | null;
          phone?: string | null;
          email?: string | null;
          licence_reference?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          phone: string | null;
          locale: 'fr' | 'ar';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          email: string;
          phone?: string | null;
          locale?: 'fr' | 'ar';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          phone?: string | null;
          locale?: 'fr' | 'ar';
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      roles: {
        Row: {
          key: string;
          sort: number;
          created_at: string;
        };
        Insert: {
          key: string;
          sort: number;
          created_at?: string;
        };
        Update: {
          key?: string;
          sort?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      permissions: {
        Row: {
          key: string;
          description: string;
          created_at: string;
        };
        Insert: {
          key: string;
          description: string;
          created_at?: string;
        };
        Update: {
          key?: string;
          description?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      role_permissions: {
        Row: {
          role_key: string;
          permission_key: string;
        };
        Insert: {
          role_key: string;
          permission_key: string;
        };
        Update: {
          role_key?: string;
          permission_key?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'role_permissions_permission_key_fkey';
            columns: ['permission_key'];
            isOneToOne: false;
            referencedRelation: 'permissions';
            referencedColumns: ['key'];
          },
          {
            foreignKeyName: 'role_permissions_role_key_fkey';
            columns: ['role_key'];
            isOneToOne: false;
            referencedRelation: 'roles';
            referencedColumns: ['key'];
          },
        ];
      };
      memberships: {
        Row: {
          id: string;
          firm_id: string;
          user_id: string;
          status: Database['public']['Enums']['membership_status'];
          joined_at: string;
          deactivated_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          user_id: string;
          status?: Database['public']['Enums']['membership_status'];
          joined_at?: string;
          deactivated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          user_id?: string;
          status?: Database['public']['Enums']['membership_status'];
          joined_at?: string;
          deactivated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'memberships_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'memberships_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      member_roles: {
        Row: {
          firm_id: string;
          membership_id: string;
          role_key: string;
          created_at: string;
        };
        Insert: {
          firm_id: string;
          membership_id: string;
          role_key: string;
          created_at?: string;
        };
        Update: {
          firm_id?: string;
          membership_id?: string;
          role_key?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'member_roles_role_key_fkey';
            columns: ['role_key'];
            isOneToOne: false;
            referencedRelation: 'roles';
            referencedColumns: ['key'];
          },
        ];
      };
      delegates: {
        Row: {
          id: string;
          firm_id: string;
          membership_id: string;
          kind: Database['public']['Enums']['delegate_kind'];
          tasks: Database['public']['Enums']['delegate_task'][];
          customs_reference: string;
          declared_on: string;
          cancelled_on: string | null;
          customs_notified_on: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          membership_id: string;
          kind: Database['public']['Enums']['delegate_kind'];
          tasks?: Database['public']['Enums']['delegate_task'][];
          customs_reference: string;
          declared_on: string;
          cancelled_on?: string | null;
          customs_notified_on?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          membership_id?: string;
          kind?: Database['public']['Enums']['delegate_kind'];
          tasks?: Database['public']['Enums']['delegate_task'][];
          customs_reference?: string;
          declared_on?: string;
          cancelled_on?: string | null;
          customs_notified_on?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'delegates_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
        ];
      };
      invitations: {
        Row: {
          id: string;
          firm_id: string;
          email: string | null;
          role_keys: string[];
          token_hash: string;
          status: Database['public']['Enums']['invitation_status'];
          expires_at: string;
          created_by: string | null;
          accepted_by: string | null;
          accepted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          email?: string | null;
          role_keys: string[];
          token_hash: string;
          status?: Database['public']['Enums']['invitation_status'];
          expires_at?: string;
          created_by?: string | null;
          accepted_by?: string | null;
          accepted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          email?: string | null;
          role_keys?: string[];
          token_hash?: string;
          status?: Database['public']['Enums']['invitation_status'];
          expires_at?: string;
          created_by?: string | null;
          accepted_by?: string | null;
          accepted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'invitations_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
        ];
      };
      business_rules: {
        Row: {
          id: string;
          firm_id: string;
          key: string;
          value: Json;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          key: string;
          value: Json;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          key?: string;
          value?: Json;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'business_rules_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
        ];
      };
      clients: {
        Row: {
          id: string;
          firm_id: string;
          name: string;
          legal_form: string | null;
          trade_register_no: string | null;
          nif: string | null;
          nis: string | null;
          tax_article: string | null;
          address: string | null;
          city: string | null;
          wilaya: string | null;
          phone: string | null;
          email: string | null;
          bank_name: string | null;
          notes: string | null;
          archived_at: string | null;
          search_text: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          name: string;
          legal_form?: string | null;
          trade_register_no?: string | null;
          nif?: string | null;
          nis?: string | null;
          tax_article?: string | null;
          address?: string | null;
          city?: string | null;
          wilaya?: string | null;
          phone?: string | null;
          email?: string | null;
          bank_name?: string | null;
          notes?: string | null;
          archived_at?: string | null;
          search_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          name?: string;
          legal_form?: string | null;
          trade_register_no?: string | null;
          nif?: string | null;
          nis?: string | null;
          tax_article?: string | null;
          address?: string | null;
          city?: string | null;
          wilaya?: string | null;
          phone?: string | null;
          email?: string | null;
          bank_name?: string | null;
          notes?: string | null;
          archived_at?: string | null;
          search_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'clients_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
        ];
      };
      client_contacts: {
        Row: {
          id: string;
          client_id: string;
          firm_id: string;
          full_name: string;
          job_title: string | null;
          phone: string | null;
          email: string | null;
          is_primary: boolean;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          client_id: string;
          firm_id: string;
          full_name: string;
          job_title?: string | null;
          phone?: string | null;
          email?: string | null;
          is_primary?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          client_id?: string;
          firm_id?: string;
          full_name?: string;
          job_title?: string | null;
          phone?: string | null;
          email?: string | null;
          is_primary?: boolean;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'client_contacts_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'client_contacts_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
        ];
      };
      product_families: {
        Row: {
          id: string;
          firm_id: string;
          name: string;
          description: string | null;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          name: string;
          description?: string | null;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          name?: string;
          description?: string | null;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_families_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
        ];
      };
      document_types: {
        Row: {
          id: string;
          firm_id: string;
          name: string;
          scope: Database['public']['Enums']['document_scope'];
          sort: number;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          name: string;
          scope?: Database['public']['Enums']['document_scope'];
          sort?: number;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          name?: string;
          scope?: Database['public']['Enums']['document_scope'];
          sort?: number;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'document_types_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
        ];
      };
      product_family_documents: {
        Row: {
          product_family_id: string;
          document_type_id: string;
          required: boolean;
          created_at: string;
        };
        Insert: {
          product_family_id: string;
          document_type_id: string;
          required?: boolean;
          created_at?: string;
        };
        Update: {
          product_family_id?: string;
          document_type_id?: string;
          required?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_family_documents_product_family_id_fkey';
            columns: ['product_family_id'];
            isOneToOne: false;
            referencedRelation: 'product_families';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_family_documents_document_type_id_fkey';
            columns: ['document_type_id'];
            isOneToOne: false;
            referencedRelation: 'document_types';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          id: string;
          firm_id: string;
          user_id: string;
          type: Database['public']['Enums']['notification_type'];
          file_id: string | null;
          payload: Json;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          user_id: string;
          type: Database['public']['Enums']['notification_type'];
          file_id?: string | null;
          payload?: Json;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          user_id?: string;
          type?: Database['public']['Enums']['notification_type'];
          file_id?: string | null;
          payload?: Json;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_log: {
        Row: {
          id: number;
          firm_id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          file_id: string | null;
          changes: Json;
          created_at: string;
        };
        Insert: {
          id?: never;
          firm_id: string;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          file_id?: string | null;
          changes?: Json;
          created_at?: string;
        };
        Update: {
          id?: never;
          firm_id?: string;
          actor_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          file_id?: string | null;
          changes?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_log_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
        ];
      };
      shipping_files: {
        Row: {
          id: string;
          firm_id: string;
          number: string;
          client_id: string;
          product_family_id: string;
          goods_description: string;
          client_reference: string | null;
          assigned_to: string | null;
          created_by: string | null;
          status: Database['public']['Enums']['file_status'];
          stage: Database['public']['Enums']['stage_key'];
          closed_at: string | null;
          cancelled_at: string | null;
          cancel_reason: string | null;
          bill_of_lading_no: string | null;
          shipping_line: string | null;
          vessel_name: string | null;
          loading_port: string | null;
          discharge_port: string | null;
          origin_country: string | null;
          incoterm: string | null;
          expected_arrival_on: string | null;
          arrived_on: string | null;
          domiciliation_ref: string | null;
          domiciliation_bank: string | null;
          invoice_no: string | null;
          invoice_amount: number | null;
          invoice_currency: string | null;
          delivery_order_no: string | null;
          delivery_order_received_on: string | null;
          declaration_status: Database['public']['Enums']['declaration_status'];
          declaration_no: string | null;
          declaration_lodged_on: string | null;
          declaration_lodged_by: string | null;
          declaration_notes: string | null;
          customs_channel: Database['public']['Enums']['customs_channel'] | null;
          channel_recorded_on: string | null;
          inspection_on: string | null;
          duties_settled_on: string | null;
          released_on: string | null;
          removed_on: string | null;
          delivered_on: string | null;
          search_text: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          number: string;
          client_id: string;
          product_family_id: string;
          goods_description: string;
          client_reference?: string | null;
          assigned_to?: string | null;
          created_by?: string | null;
          status?: Database['public']['Enums']['file_status'];
          stage?: Database['public']['Enums']['stage_key'];
          closed_at?: string | null;
          cancelled_at?: string | null;
          cancel_reason?: string | null;
          bill_of_lading_no?: string | null;
          shipping_line?: string | null;
          vessel_name?: string | null;
          loading_port?: string | null;
          discharge_port?: string | null;
          origin_country?: string | null;
          incoterm?: string | null;
          expected_arrival_on?: string | null;
          arrived_on?: string | null;
          domiciliation_ref?: string | null;
          domiciliation_bank?: string | null;
          invoice_no?: string | null;
          invoice_amount?: number | null;
          invoice_currency?: string | null;
          delivery_order_no?: string | null;
          delivery_order_received_on?: string | null;
          declaration_status?: Database['public']['Enums']['declaration_status'];
          declaration_no?: string | null;
          declaration_lodged_on?: string | null;
          declaration_lodged_by?: string | null;
          declaration_notes?: string | null;
          customs_channel?: Database['public']['Enums']['customs_channel'] | null;
          channel_recorded_on?: string | null;
          inspection_on?: string | null;
          duties_settled_on?: string | null;
          released_on?: string | null;
          removed_on?: string | null;
          delivered_on?: string | null;
          search_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          number?: string;
          client_id?: string;
          product_family_id?: string;
          goods_description?: string;
          client_reference?: string | null;
          assigned_to?: string | null;
          created_by?: string | null;
          status?: Database['public']['Enums']['file_status'];
          stage?: Database['public']['Enums']['stage_key'];
          closed_at?: string | null;
          cancelled_at?: string | null;
          cancel_reason?: string | null;
          bill_of_lading_no?: string | null;
          shipping_line?: string | null;
          vessel_name?: string | null;
          loading_port?: string | null;
          discharge_port?: string | null;
          origin_country?: string | null;
          incoterm?: string | null;
          expected_arrival_on?: string | null;
          arrived_on?: string | null;
          domiciliation_ref?: string | null;
          domiciliation_bank?: string | null;
          invoice_no?: string | null;
          invoice_amount?: number | null;
          invoice_currency?: string | null;
          delivery_order_no?: string | null;
          delivery_order_received_on?: string | null;
          declaration_status?: Database['public']['Enums']['declaration_status'];
          declaration_no?: string | null;
          declaration_lodged_on?: string | null;
          declaration_lodged_by?: string | null;
          declaration_notes?: string | null;
          customs_channel?: Database['public']['Enums']['customs_channel'] | null;
          channel_recorded_on?: string | null;
          inspection_on?: string | null;
          duties_settled_on?: string | null;
          released_on?: string | null;
          removed_on?: string | null;
          delivered_on?: string | null;
          search_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'shipping_files_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'shipping_files_product_family_id_fkey';
            columns: ['product_family_id'];
            isOneToOne: false;
            referencedRelation: 'product_families';
            referencedColumns: ['id'];
          },
        ];
      };
      file_containers: {
        Row: {
          id: string;
          firm_id: string;
          file_id: string;
          container_no: string;
          container_type: string | null;
          seal_no: string | null;
          weight_kg: number | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          file_id: string;
          container_no: string;
          container_type?: string | null;
          seal_no?: string | null;
          weight_kg?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          file_id?: string;
          container_no?: string;
          container_type?: string | null;
          seal_no?: string | null;
          weight_kg?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'file_containers_file_id_fkey';
            columns: ['file_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_files';
            referencedColumns: ['id'];
          },
        ];
      };
      file_debours: {
        Row: {
          id: string;
          firm_id: string;
          file_id: string;
          category: string;
          description: string;
          amount_dzd: number;
          receipt_no: string | null;
          paid_by: string;
          paid_on: string | null;
          status: string;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          file_id: string;
          category: string;
          description: string;
          amount_dzd: number;
          receipt_no?: string | null;
          paid_by?: string;
          paid_on?: string | null;
          status?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          file_id?: string;
          category?: string;
          description?: string;
          amount_dzd?: number;
          receipt_no?: string | null;
          paid_by?: string;
          paid_on?: string | null;
          status?: string;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'file_debours_file_id_fkey';
            columns: ['file_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_files';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'file_debours_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
        ];
      };
      file_stage_history: {
        Row: {
          id: string;
          firm_id: string;
          file_id: string;
          from_stage: Database['public']['Enums']['stage_key'] | null;
          to_stage: Database['public']['Enums']['stage_key'];
          changed_by: string | null;
          changed_at: string;
          note: string | null;
        };
        Insert: {
          id?: string;
          firm_id: string;
          file_id: string;
          from_stage?: Database['public']['Enums']['stage_key'] | null;
          to_stage: Database['public']['Enums']['stage_key'];
          changed_by?: string | null;
          changed_at?: string;
          note?: string | null;
        };
        Update: {
          id?: string;
          firm_id?: string;
          file_id?: string;
          from_stage?: Database['public']['Enums']['stage_key'] | null;
          to_stage?: Database['public']['Enums']['stage_key'];
          changed_by?: string | null;
          changed_at?: string;
          note?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'file_stage_history_file_id_fkey';
            columns: ['file_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_files';
            referencedColumns: ['id'];
          },
        ];
      };
      file_notes: {
        Row: {
          id: string;
          firm_id: string;
          file_id: string;
          body: string;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          file_id: string;
          body: string;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          file_id?: string;
          body?: string;
          created_by?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'file_notes_file_id_fkey';
            columns: ['file_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_files';
            referencedColumns: ['id'];
          },
        ];
      };
      file_counters: {
        Row: {
          firm_id: string;
          year: number;
          last_number: number;
        };
        Insert: {
          firm_id: string;
          year: number;
          last_number?: number;
        };
        Update: {
          firm_id?: string;
          year?: number;
          last_number?: number;
        };
        Relationships: [];
      };
      documents: {
        Row: {
          id: string;
          firm_id: string;
          client_id: string;
          file_id: string | null;
          document_type_id: string;
          title: string | null;
          current_version_id: string | null;
          deleted_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          client_id: string;
          file_id?: string | null;
          document_type_id: string;
          title?: string | null;
          current_version_id?: string | null;
          deleted_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          client_id?: string;
          file_id?: string | null;
          document_type_id?: string;
          title?: string | null;
          current_version_id?: string | null;
          deleted_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'documents_firm_id_fkey';
            columns: ['firm_id'];
            isOneToOne: false;
            referencedRelation: 'firms';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'documents_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'documents_file_id_fkey';
            columns: ['file_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_files';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'documents_document_type_id_fkey';
            columns: ['document_type_id'];
            isOneToOne: false;
            referencedRelation: 'document_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'documents_current_version_fkey';
            columns: ['current_version_id'];
            isOneToOne: false;
            referencedRelation: 'document_versions';
            referencedColumns: ['id'];
          },
        ];
      };
      document_versions: {
        Row: {
          id: string;
          firm_id: string;
          document_id: string;
          version_no: number;
          storage_path: string;
          original_name: string;
          mime_type: string;
          size_bytes: number;
          status: Database['public']['Enums']['document_status'];
          verified_by: string | null;
          verified_at: string | null;
          rejected_reason: string | null;
          uploaded_by: string;
          uploaded_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          document_id: string;
          version_no?: number;
          storage_path: string;
          original_name: string;
          mime_type: string;
          size_bytes: number;
          status?: Database['public']['Enums']['document_status'];
          verified_by?: string | null;
          verified_at?: string | null;
          rejected_reason?: string | null;
          uploaded_by: string;
          uploaded_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          document_id?: string;
          version_no?: number;
          storage_path?: string;
          original_name?: string;
          mime_type?: string;
          size_bytes?: number;
          status?: Database['public']['Enums']['document_status'];
          verified_by?: string | null;
          verified_at?: string | null;
          rejected_reason?: string | null;
          uploaded_by?: string;
          uploaded_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'document_versions_document_id_fkey';
            columns: ['document_id'];
            isOneToOne: false;
            referencedRelation: 'documents';
            referencedColumns: ['id'];
          },
        ];
      };
      authorisations: {
        Row: {
          id: string;
          firm_id: string;
          client_id: string;
          file_id: string | null;
          kind: string;
          issuing_body: string | null;
          reference: string | null;
          status: Database['public']['Enums']['authorisation_status'];
          requested_on: string | null;
          obtained_on: string | null;
          expires_on: string | null;
          single_window_entered_on: string | null;
          document_id: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          firm_id: string;
          client_id: string;
          file_id?: string | null;
          kind: string;
          issuing_body?: string | null;
          reference?: string | null;
          status?: Database['public']['Enums']['authorisation_status'];
          requested_on?: string | null;
          obtained_on?: string | null;
          expires_on?: string | null;
          single_window_entered_on?: string | null;
          document_id?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          firm_id?: string;
          client_id?: string;
          file_id?: string | null;
          kind?: string;
          issuing_body?: string | null;
          reference?: string | null;
          status?: Database['public']['Enums']['authorisation_status'];
          requested_on?: string | null;
          obtained_on?: string | null;
          expires_on?: string | null;
          single_window_entered_on?: string | null;
          document_id?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'authorisations_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'authorisations_file_id_fkey';
            columns: ['file_id'];
            isOneToOne: false;
            referencedRelation: 'shipping_files';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      team_members: {
        Row: {
          id: string;
          firm_id: string;
          user_id: string;
          full_name: string;
          email: string;
          phone: string | null;
          status: Database['public']['Enums']['membership_status'];
          joined_at: string;
          deactivated_at: string | null;
          role_keys: string[];
          can_sign: boolean;
          updated_at: string;
        };
        Relationships: [];
      };
      file_deadlines: {
        Row: {
          firm_id: string;
          file_id: string;
          kind: 'declaration_due' | 'storage_ends' | 'removal_due' | 'authorisation_expires';
          authorisation_id: string | null;
          due_on: string;
          days_left: number;
          severity: 'overdue' | 'soon' | 'ok';
        };
        Relationships: [];
      };
      file_list: {
        Row: {
          id: string;
          firm_id: string;
          number: string;
          stage: Database['public']['Enums']['stage_key'];
          status: Database['public']['Enums']['file_status'];
          client_id: string;
          client_name: string;
          assigned_to: string | null;
          assignee_name: string | null;
          goods_description: string;
          arrived_on: string | null;
          declaration_status: Database['public']['Enums']['declaration_status'];
          customs_channel: Database['public']['Enums']['customs_channel'] | null;
          next_deadline_on: string | null;
          next_deadline_kind: 'declaration_due' | 'storage_ends' | 'removal_due' | 'authorisation_expires' | null;
          next_deadline_severity: 'overdue' | 'soon' | 'ok' | null;
          missing_count: number;
          updated_at: string;
          created_at: string;
          search_text: string | null;
        };
        Relationships: [];
      };
      file_checklist: {
        Row: {
          file_id: string;
          document_type_id: string;
          document_id: string | null;
          status: 'missing' | 'pending' | 'verified' | 'rejected';
          file_number: string;
          file_status: Database['public']['Enums']['file_status'];
          client_id: string;
          client_name: string;
          assigned_to: string | null;
          document_type_name: string;
          document_type_scope: Database['public']['Enums']['document_scope'];
          document_type_sort: number;
          next_deadline_on: string | null;
          version_id: string | null;
          version_no: number | null;
          original_name: string | null;
          size_bytes: number | null;
          uploaded_at: string | null;
          uploaded_by: string | null;
          uploader_name: string | null;
          rejected_reason: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      get_my_context: {
        Args: Record<string, never>;
        Returns: Json;
      };
      create_firm: {
        Args: {
          p_name: string;
          p_phone?: string | null;
          p_city?: string | null;
        };
        Returns: string;
      };
      create_invitation: {
        Args: {
          p_role_keys: string[];
          p_email?: string | null;
          p_expires_in_days?: number | null;
        };
        Returns: {
          id: string;
          token: string;
        };
      };
      revoke_invitation: {
        Args: {
          p_invitation_id: string;
        };
        Returns: void;
      };
      get_invitation_preview: {
        Args: {
          p_token: string;
        };
        Returns: {
          status: 'pending' | 'expired' | 'used' | 'revoked' | 'invalid';
          firm_name?: string;
          role_keys?: string[];
          email_required?: boolean;
          expires_at?: string;
        };
      };
      accept_invitation: {
        Args: {
          p_token: string;
        };
        Returns: string;
      };
      set_member_roles: {
        Args: {
          p_membership_id: string;
          p_role_keys: string[];
        };
        Returns: void;
      };
      deactivate_member: {
        Args: {
          p_membership_id: string;
        };
        Returns: void;
      };
      reactivate_member: {
        Args: {
          p_membership_id: string;
        };
        Returns: void;
      };
      upsert_delegate: {
        Args: {
          p_membership_id: string;
          p_kind: Database['public']['Enums']['delegate_kind'];
          p_tasks: Database['public']['Enums']['delegate_task'][];
          p_customs_reference: string;
          p_declared_on: string;
          p_notes?: string | null;
          p_customs_notified_on?: string | null;
          p_delegate_id?: string | null;
        };
        Returns: string;
      };
      cancel_delegate: {
        Args: {
          p_delegate_id: string;
          p_cancelled_on?: string | null;
        };
        Returns: void;
      };
      create_file: {
        Args: {
          p_client_id: string;
          p_product_family_id: string;
          p_goods_description: string;
          p_assigned_to?: string | null;
          p_stage?: Database['public']['Enums']['stage_key'];
          p_client_reference?: string | null;
        };
        Returns: {
          id: string;
          number: string;
        };
      };
      change_stage: {
        Args: {
          p_file_id: string;
          p_to_stage: Database['public']['Enums']['stage_key'];
          p_note?: string | null;
        };
        Returns: void;
      };
      assign_files: {
        Args: {
          p_file_ids: string[];
          p_assignee?: string | null;
        };
        Returns: void;
      };
      record_delivery_order: {
        Args: {
          p_file_id: string;
          p_number: string;
          p_received_on: string;
        };
        Returns: void;
      };
      record_channel_result: {
        Args: {
          p_file_id: string;
          p_channel: Database['public']['Enums']['customs_channel'];
          p_inspection_on?: string | null;
        };
        Returns: void;
      };
      close_file: {
        Args: {
          p_file_id: string;
        };
        Returns: void;
      };
      cancel_file: {
        Args: {
          p_file_id: string;
          p_reason: string;
        };
        Returns: void;
      };
      start_declaration: {
        Args: {
          p_file_id: string;
        };
        Returns: void;
      };
      mark_ready_to_lodge: {
        Args: {
          p_file_id: string;
          p_confirm_incomplete?: boolean;
          p_reason?: string | null;
        };
        Returns: void;
      };
      mark_declaration_lodged: {
        Args: {
          p_file_id: string;
          p_declaration_no: string;
          p_lodged_on: string;
        };
        Returns: void;
      };
      register_document_version: {
        Args: {
          p_client_id: string;
          p_file_id: string | null;
          p_document_type_id: string;
          p_title?: string | null;
          p_storage_path: string;
          p_original_name: string;
          p_mime_type: string;
          p_size_bytes: number;
          p_document_id?: string | null;
        };
        Returns: {
          document_id: string;
          version_id: string;
          version_no: number;
        };
      };
      verify_document: {
        Args: {
          p_version_id: string;
        };
        Returns: {
          success: boolean;
        };
      };
      reject_document: {
        Args: {
          p_version_id: string;
          p_reason: string;
        };
        Returns: {
          success: boolean;
        };
      };
      delete_document: {
        Args: {
          p_document_id: string;
        };
        Returns: {
          success: boolean;
        };
      };
      log_access: {
        Args: {
          p_entity_type: string;
          p_entity_id: string;
        };
        Returns: void;
      };
      mark_notifications_read: {
        Args: {
          p_ids?: string[] | null;
        };
        Returns: void;
      };
      search_global: {
        Args: {
          p_q: string;
        };
        Returns: {
          files: Array<{
            id: string;
            number: string;
            client_name: string;
            goods_description: string;
          }>;
          clients: Array<{
            id: string;
            name: string;
            nif: string | null;
          }>;
        };
      };
    };
    Enums: {
      stage_key:
        | 'pre_domiciliation'
        | 'shipment'
        | 'arrival'
        | 'delivery_order'
        | 'declaration'
        | 'inspection'
        | 'duties'
        | 'release'
        | 'delivery_invoicing';
      file_status: 'open' | 'closed' | 'cancelled';
      declaration_status:
        | 'not_started'
        | 'in_preparation'
        | 'ready_to_lodge'
        | 'lodged';
      customs_channel: 'green' | 'orange' | 'red';
      document_status: 'pending' | 'verified' | 'rejected';
      document_scope: 'file' | 'client';
      authorisation_status:
        | 'to_request'
        | 'requested'
        | 'obtained'
        | 'refused';
      membership_status: 'active' | 'deactivated';
      invitation_status: 'pending' | 'accepted' | 'revoked';
      delegate_kind: 'licence_holder' | 'delegate';
      delegate_task:
        | 'sign_declarations'
        | 'present_goods'
        | 'other_formalities';
      notification_type:
        | 'file_assigned'
        | 'document_rejected'
        | 'invitation_accepted'
        | 'roles_changed';
    };
    CompositeTypes: Record<string, never>;
  };
};
