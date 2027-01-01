export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      attendance_absences: {
        Row: {
          created_at: string
          employee_id: string
          end_date: string
          id: string
          note: string | null
          requested_resolver: string | null
          resolved_at: string | null
          resolved_by: string | null
          start_date: string
          status: Database["public"]["Enums"]["dochazka_absence_status"]
          type: Database["public"]["Enums"]["dochazka_absence_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employee_id: string
          end_date: string
          id?: string
          note?: string | null
          requested_resolver?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["dochazka_absence_status"]
          type: Database["public"]["Enums"]["dochazka_absence_type"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          employee_id?: string
          end_date?: string
          id?: string
          note?: string | null
          requested_resolver?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["dochazka_absence_status"]
          type?: Database["public"]["Enums"]["dochazka_absence_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_absences_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "attendance_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_absences_requested_resolver_fkey"
            columns: ["requested_resolver"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_absences_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "attendance_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_employee_pins: {
        Row: {
          employee_id: string
          failed_attempts: number
          lock_until: string | null
          pin: string
          pin_hash: string | null
          pin_lookup: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          employee_id: string
          failed_attempts?: number
          lock_until?: string | null
          pin: string
          pin_hash?: string | null
          pin_lookup?: string | null
          updated_at?: string
        }
        Update: {
          employee_id?: string
          failed_attempts?: number
          lock_until?: string | null
          pin?: string
          pin_hash?: string | null
          pin_lookup?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_employee_pins_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: true
            referencedRelation: "attendance_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_employees: {
        Row: {
          active: boolean
          avatar_color: string
          can_approve_absences: boolean
          created_at: string
          employment_types: string[]
          id: string
          name: string
          role: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          avatar_color?: string
          can_approve_absences?: boolean
          created_at?: string
          employment_types?: string[]
          id?: string
          name: string
          role?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          avatar_color?: string
          can_approve_absences?: boolean
          created_at?: string
          employment_types?: string[]
          id?: string
          name?: string
          role?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      attendance_notifications: {
        Row: {
          created_at: string
          id: string
          is_for_manager: boolean
          message: string
          meta: NonNullable<Json>
          read: boolean
          recipient_employee_id: string | null
          title: string
          type: Database["public"]["Enums"]["dochazka_notification_type"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_for_manager?: boolean
          message: string
          meta?: NonNullable<Json>
          read?: boolean
          recipient_employee_id?: string | null
          title: string
          type: Database["public"]["Enums"]["dochazka_notification_type"]
        }
        Update: {
          created_at?: string
          id?: string
          is_for_manager?: boolean
          message?: string
          meta?: NonNullable<Json>
          read?: boolean
          recipient_employee_id?: string | null
          title?: string
          type?: Database["public"]["Enums"]["dochazka_notification_type"]
        }
        Relationships: [
          {
            foreignKeyName: "attendance_notifications_recipient_employee_id_fkey"
            columns: ["recipient_employee_id"]
            isOneToOne: false
            referencedRelation: "attendance_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_pin_ip_allowlist: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          ip_cidr: unknown
          label: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          ip_cidr: unknown
          label?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          ip_cidr?: unknown
          label?: string | null
        }
        Relationships: []
      }
      attendance_records: {
        Row: {
          approval_note: string | null
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          break_duration: number
          check_in: string
          check_out: string | null
          created_at: string
          date: string
          employee_id: string
          geo_accuracy: number | null
          geo_lat: number | null
          geo_lng: number | null
          hours_worked: number
          id: string
          note: string | null
          shift_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_note?: string | null
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          break_duration?: number
          check_in: string
          check_out?: string | null
          created_at?: string
          date: string
          employee_id: string
          geo_accuracy?: number | null
          geo_lat?: number | null
          geo_lng?: number | null
          hours_worked?: number
          id?: string
          note?: string | null
          shift_id?: string | null
          updated_at?: string
        }
        Update: {
          approval_note?: string | null
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          break_duration?: number
          check_in?: string
          check_out?: string | null
          created_at?: string
          date?: string
          employee_id?: string
          geo_accuracy?: number | null
          geo_lat?: number | null
          geo_lng?: number | null
          hours_worked?: number
          id?: string
          note?: string | null
          shift_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "attendance_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "attendance_shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_settings: {
        Row: {
          custom_message_prefix: string
          daily_overtime_threshold_hours: number
          id: boolean
          late_arrival_buffer_minutes: number
          no_show_buffer_minutes: number
          notify_employee_absence_resolved: boolean
          notify_employee_late: boolean
          notify_employee_shift_ending: boolean
          notify_manager_absence_pending: boolean
          notify_manager_no_show: boolean
          require_record_approval: boolean
          rounding_minutes: number
          shift_ending_minutes_threshold: number
          updated_at: string
          weekly_overtime_threshold_hours: number
        }
        ComputedFields: never
        Insert: {
          custom_message_prefix?: string
          daily_overtime_threshold_hours?: number
          id?: boolean
          late_arrival_buffer_minutes?: number
          no_show_buffer_minutes?: number
          notify_employee_absence_resolved?: boolean
          notify_employee_late?: boolean
          notify_employee_shift_ending?: boolean
          notify_manager_absence_pending?: boolean
          notify_manager_no_show?: boolean
          require_record_approval?: boolean
          rounding_minutes?: number
          shift_ending_minutes_threshold?: number
          updated_at?: string
          weekly_overtime_threshold_hours?: number
        }
        Update: {
          custom_message_prefix?: string
          daily_overtime_threshold_hours?: number
          id?: boolean
          late_arrival_buffer_minutes?: number
          no_show_buffer_minutes?: number
          notify_employee_absence_resolved?: boolean
          notify_employee_late?: boolean
          notify_employee_shift_ending?: boolean
          notify_manager_absence_pending?: boolean
          notify_manager_no_show?: boolean
          require_record_approval?: boolean
          rounding_minutes?: number
          shift_ending_minutes_threshold?: number
          updated_at?: string
          weekly_overtime_threshold_hours?: number
        }
        Relationships: []
      }
      attendance_shifts: {
        Row: {
          color: string
          created_at: string
          end_time: string
          id: string
          name: string
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          end_time: string
          id?: string
          name: string
          start_time: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          end_time?: string
          id?: string
          name?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_label: string | null
          id: string
          module: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_label?: string | null
          id?: string
          module: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_label?: string | null
          id?: string
          module?: string
        }
        Relationships: []
      }
      backup_runs: {
        Row: {
          created_at: string
          drive_file_id: string | null
          drive_file_name: string | null
          drive_web_view_link: string | null
          duration_ms: number | null
          error: string | null
          finished_at: string | null
          id: string
          kind: string
          rows_count: number | null
          size_bytes: number | null
          started_at: string
          started_by: string | null
          status: string
          tables_count: number | null
          trigger: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          drive_file_id?: string | null
          drive_file_name?: string | null
          drive_web_view_link?: string | null
          duration_ms?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          kind?: string
          rows_count?: number | null
          size_bytes?: number | null
          started_at?: string
          started_by?: string | null
          status?: string
          tables_count?: number | null
          trigger?: string
        }
        Update: {
          created_at?: string
          drive_file_id?: string | null
          drive_file_name?: string | null
          drive_web_view_link?: string | null
          duration_ms?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          kind?: string
          rows_count?: number | null
          size_bytes?: number | null
          started_at?: string
          started_by?: string | null
          status?: string
          tables_count?: number | null
          trigger?: string
        }
        Relationships: []
      }
      backup_settings: {
        Row: {
          auto_backup_enabled: boolean
          created_at: string
          drive_account_email: string | null
          drive_folder_id: string | null
          drive_folder_name: string | null
          github_auto_enabled: boolean
          github_branch: string | null
          github_owner: string | null
          github_repo: string | null
          id: string
          last_backup_at: string | null
          last_connected_at: string | null
          last_github_snapshot_at: string | null
          next_backup_at: string | null
          schedule_day_of_month: number
          schedule_day_of_week: number
          schedule_frequency: string
          schedule_interval_hours: number
          schedule_time: string
          singleton: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          auto_backup_enabled?: boolean
          created_at?: string
          drive_account_email?: string | null
          drive_folder_id?: string | null
          drive_folder_name?: string | null
          github_auto_enabled?: boolean
          github_branch?: string | null
          github_owner?: string | null
          github_repo?: string | null
          id?: string
          last_backup_at?: string | null
          last_connected_at?: string | null
          last_github_snapshot_at?: string | null
          next_backup_at?: string | null
          schedule_day_of_month?: number
          schedule_day_of_week?: number
          schedule_frequency?: string
          schedule_interval_hours?: number
          schedule_time?: string
          singleton?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          auto_backup_enabled?: boolean
          created_at?: string
          drive_account_email?: string | null
          drive_folder_id?: string | null
          drive_folder_name?: string | null
          github_auto_enabled?: boolean
          github_branch?: string | null
          github_owner?: string | null
          github_repo?: string | null
          id?: string
          last_backup_at?: string | null
          last_connected_at?: string | null
          last_github_snapshot_at?: string | null
          next_backup_at?: string | null
          schedule_day_of_month?: number
          schedule_day_of_week?: number
          schedule_frequency?: string
          schedule_interval_hours?: number
          schedule_time?: string
          singleton?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      backups: {
        Row: {
          created_at: string
          db_files_count: number
          drive_folder_id: string | null
          drive_folder_name: string | null
          error: string | null
          files_count: number
          finished_at: string | null
          id: string
          scope: string | null
          started_at: string
          status: string
          storage_files_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          db_files_count?: number
          drive_folder_id?: string | null
          drive_folder_name?: string | null
          error?: string | null
          files_count?: number
          finished_at?: string | null
          id?: string
          scope?: string | null
          started_at?: string
          status?: string
          storage_files_count?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          db_files_count?: number
          drive_folder_id?: string | null
          drive_folder_name?: string | null
          error?: string | null
          files_count?: number
          finished_at?: string | null
          id?: string
          scope?: string | null
          started_at?: string
          status?: string
          storage_files_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      claim_attachments: {
        Row: {
          category: string
          claim_id: string
          created_at: string
          file_name: string
          file_path: string
          id: string
          mime_type: string | null
          size: number | null
        }
        ComputedFields: never
        Insert: {
          category: string
          claim_id: string
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          mime_type?: string | null
          size?: number | null
        }
        Update: {
          category?: string
          claim_id?: string
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          mime_type?: string | null
          size?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "claim_attachments_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "claims"
            referencedColumns: ["id"]
          },
        ]
      }
      claim_events: {
        Row: {
          claim_id: string
          created_at: string
          id: string
          message: string
          type: string
        }
        ComputedFields: never
        Insert: {
          claim_id: string
          created_at?: string
          id?: string
          message: string
          type: string
        }
        Update: {
          claim_id?: string
          created_at?: string
          id?: string
          message?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "claim_events_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "claims"
            referencedColumns: ["id"]
          },
        ]
      }
      claim_tasks: {
        Row: {
          claim_id: string
          created_at: string
          done: boolean
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          claim_id: string
          created_at?: string
          done?: boolean
          id?: string
          title: string
        }
        Update: {
          claim_id?: string
          created_at?: string
          done?: boolean
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "claim_tasks_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "claims"
            referencedColumns: ["id"]
          },
        ]
      }
      claims: {
        Row: {
          accident_record: string | null
          address: string | null
          assignee_id: string | null
          assignee_name: string | null
          claim_number: string | null
          company: string | null
          created_at: string
          created_by: string | null
          email: string | null
          event_at: string | null
          first_name: string
          ico: string | null
          id: string
          insurer: string | null
          insurer_record: string | null
          last_name: string
          liquidation_type: string | null
          loan_lease: string | null
          location: string | null
          notes: string | null
          phone: string
          pu_number: string | null
          signature: string
          status: Database["public"]["Enums"]["claim_status"]
          updated_at: string
          upload_token: string
          vat_paid: boolean
          vat_payer: string | null
        }
        ComputedFields: never
        Insert: {
          accident_record?: string | null
          address?: string | null
          assignee_id?: string | null
          assignee_name?: string | null
          claim_number?: string | null
          company?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          event_at?: string | null
          first_name: string
          ico?: string | null
          id?: string
          insurer?: string | null
          insurer_record?: string | null
          last_name: string
          liquidation_type?: string | null
          loan_lease?: string | null
          location?: string | null
          notes?: string | null
          phone: string
          pu_number?: string | null
          signature: string
          status?: Database["public"]["Enums"]["claim_status"]
          updated_at?: string
          upload_token?: string
          vat_paid?: boolean
          vat_payer?: string | null
        }
        Update: {
          accident_record?: string | null
          address?: string | null
          assignee_id?: string | null
          assignee_name?: string | null
          claim_number?: string | null
          company?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          event_at?: string | null
          first_name?: string
          ico?: string | null
          id?: string
          insurer?: string | null
          insurer_record?: string | null
          last_name?: string
          liquidation_type?: string | null
          loan_lease?: string | null
          location?: string | null
          notes?: string | null
          phone?: string
          pu_number?: string | null
          signature?: string
          status?: Database["public"]["Enums"]["claim_status"]
          updated_at?: string
          upload_token?: string
          vat_paid?: boolean
          vat_payer?: string | null
        }
        Relationships: []
      }
      cleaning_logs: {
        Row: {
          created_at: string
          done_by: string | null
          done_by_name: string | null
          id: string
          log_date: string
          note: string | null
          task_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done_by?: string | null
          done_by_name?: string | null
          id?: string
          log_date?: string
          note?: string | null
          task_id: string
        }
        Update: {
          created_at?: string
          done_by?: string | null
          done_by_name?: string | null
          id?: string
          log_date?: string
          note?: string | null
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cleaning_logs_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "cleaning_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      cleaning_tasks: {
        Row: {
          active: boolean
          assignee_id: string | null
          assignee_name: string | null
          category: string
          created_at: string
          frequency: string
          id: string
          note: string | null
          sort_order: number
          title: string
          updated_at: string
          weekdays: number[]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          assignee_id?: string | null
          assignee_name?: string | null
          category?: string
          created_at?: string
          frequency?: string
          id?: string
          note?: string | null
          sort_order?: number
          title: string
          updated_at?: string
          weekdays?: number[]
        }
        Update: {
          active?: boolean
          assignee_id?: string | null
          assignee_name?: string | null
          category?: string
          created_at?: string
          frequency?: string
          id?: string
          note?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
          weekdays?: number[]
        }
        Relationships: []
      }
      clients: {
        Row: {
          address: string | null
          company: string | null
          created_at: string
          dic: string | null
          email: string | null
          full_name: string
          ico: string | null
          id: string
          notes: string | null
          owner_id: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          company?: string | null
          created_at?: string
          dic?: string | null
          email?: string | null
          full_name: string
          ico?: string | null
          id?: string
          notes?: string | null
          owner_id?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          company?: string | null
          created_at?: string
          dic?: string | null
          email?: string | null
          full_name?: string
          ico?: string | null
          id?: string
          notes?: string | null
          owner_id?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      deal_contacts: {
        Row: {
          author_id: string | null
          author_name: string | null
          contact_at: string
          created_at: string
          deal_id: string
          id: string
          kind: string
          note: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          author_name?: string | null
          contact_at?: string
          created_at?: string
          deal_id: string
          id?: string
          kind?: string
          note: string
        }
        Update: {
          author_id?: string | null
          author_name?: string | null
          contact_at?: string
          created_at?: string
          deal_id?: string
          id?: string
          kind?: string
          note?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_contacts_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_stage_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          changed_by_name: string | null
          deal_id: string
          duration_seconds: number | null
          from_stage: string | null
          id: string
          to_stage: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          changed_by_name?: string | null
          deal_id: string
          duration_seconds?: number | null
          from_stage?: string | null
          id?: string
          to_stage: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          changed_by_name?: string | null
          deal_id?: string
          duration_seconds?: number | null
          from_stage?: string | null
          id?: string
          to_stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_stage_history_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      deals: {
        Row: {
          ai_summary: string | null
          ai_summary_at: string | null
          client_name: string | null
          contact: string | null
          created_at: string
          deal_type: string
          expected_close_date: string | null
          financing: string | null
          follow_up_at: string | null
          follow_up_notified_at: string | null
          id: string
          lost_reason: string | null
          notes: string | null
          owner_id: string | null
          owner_name: string | null
          stage: string
          stage_changed_at: string
          test_drive_at: string | null
          title: string
          trade_in_vehicle: string | null
          updated_at: string
          value_czk: number | null
          vehicle: string | null
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string | null
          ai_summary_at?: string | null
          client_name?: string | null
          contact?: string | null
          created_at?: string
          deal_type?: string
          expected_close_date?: string | null
          financing?: string | null
          follow_up_at?: string | null
          follow_up_notified_at?: string | null
          id?: string
          lost_reason?: string | null
          notes?: string | null
          owner_id?: string | null
          owner_name?: string | null
          stage?: string
          stage_changed_at?: string
          test_drive_at?: string | null
          title: string
          trade_in_vehicle?: string | null
          updated_at?: string
          value_czk?: number | null
          vehicle?: string | null
        }
        Update: {
          ai_summary?: string | null
          ai_summary_at?: string | null
          client_name?: string | null
          contact?: string | null
          created_at?: string
          deal_type?: string
          expected_close_date?: string | null
          financing?: string | null
          follow_up_at?: string | null
          follow_up_notified_at?: string | null
          id?: string
          lost_reason?: string | null
          notes?: string | null
          owner_id?: string | null
          owner_name?: string | null
          stage?: string
          stage_changed_at?: string
          test_drive_at?: string | null
          title?: string
          trade_in_vehicle?: string | null
          updated_at?: string
          value_czk?: number | null
          vehicle?: string | null
        }
        Relationships: []
      }
      defects: {
        Row: {
          created_at: string
          description: string | null
          id: string
          photos: NonNullable<Json>
          priority: string
          reported_by: string
          reporter_name: string | null
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          resolver_name: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          photos?: NonNullable<Json>
          priority?: string
          reported_by: string
          reporter_name?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolver_name?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          photos?: NonNullable<Json>
          priority?: string
          reported_by?: string
          reporter_name?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolver_name?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      deletion_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          entity_id: string
          entity_label: string
          entity_type: string
          id: string
          reason: string
          requested_by: string
          status: Database["public"]["Enums"]["deletion_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          entity_id: string
          entity_label?: string
          entity_type: string
          id?: string
          reason: string
          requested_by: string
          status?: Database["public"]["Enums"]["deletion_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          entity_id?: string
          entity_label?: string
          entity_type?: string
          id?: string
          reason?: string
          requested_by?: string
          status?: Database["public"]["Enums"]["deletion_status"]
          updated_at?: string
        }
        Relationships: []
      }
      demo_order_documents: {
        Row: {
          client_id: string
          created_at: string
          file_name: string
          id: string
          kind: string
          mime: string
          order_id: string
          signed_at: string | null
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          file_name: string
          id?: string
          kind: string
          mime?: string
          order_id: string
          signed_at?: string | null
          storage_path: string
        }
        Update: {
          client_id?: string
          created_at?: string
          file_name?: string
          id?: string
          kind?: string
          mime?: string
          order_id?: string
          signed_at?: string | null
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "demo_order_documents_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demo_order_documents_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "demo_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_order_events: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          created_at: string
          id: string
          message: string
          meta: Json | null
          order_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          id?: string
          message: string
          meta?: Json | null
          order_id: string
          type: string
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          id?: string
          message?: string
          meta?: Json | null
          order_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "demo_order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "demo_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_order_signatures: {
        Row: {
          consumed_at: string | null
          created_at: string
          id: string
          ip: string | null
          mode: string
          order_id: string
          signature_data: string | null
          signed_at: string | null
          signer_name: string | null
          token: string | null
          token_expires_at: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          created_at?: string
          id?: string
          ip?: string | null
          mode: string
          order_id: string
          signature_data?: string | null
          signed_at?: string | null
          signer_name?: string | null
          token?: string | null
          token_expires_at?: string | null
          user_agent?: string | null
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          id?: string
          ip?: string | null
          mode?: string
          order_id?: string
          signature_data?: string | null
          signed_at?: string | null
          signer_name?: string | null
          token?: string | null
          token_expires_at?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "demo_order_signatures_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "demo_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      demo_orders: {
        Row: {
          assignee_id: string | null
          assignee_name: string | null
          barva: string | null
          cena_celkem_bez_dph: number
          cena_celkem_s_dph: number
          client_id: string
          created_at: string
          created_by: string | null
          datum_dodani: string | null
          datum_objednavky: string
          id: string
          invoice_number: string | null
          line_items: NonNullable<Json>
          model_verze: string | null
          najete_km: number | null
          notes: string | null
          order_number: string | null
          registrace_datum: string | null
          rok_vyroby: number | null
          rz: string | null
          seller_signature_data: string | null
          seller_signed_at: string | null
          seller_signer_name: string | null
          status: string
          updated_at: string
          vin: string | null
          zaloha: number
          zaruka_spustena_od: string | null
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          assignee_name?: string | null
          barva?: string | null
          cena_celkem_bez_dph?: number
          cena_celkem_s_dph?: number
          client_id: string
          created_at?: string
          created_by?: string | null
          datum_dodani?: string | null
          datum_objednavky?: string
          id?: string
          invoice_number?: string | null
          line_items?: NonNullable<Json>
          model_verze?: string | null
          najete_km?: number | null
          notes?: string | null
          order_number?: string | null
          registrace_datum?: string | null
          rok_vyroby?: number | null
          rz?: string | null
          seller_signature_data?: string | null
          seller_signed_at?: string | null
          seller_signer_name?: string | null
          status?: string
          updated_at?: string
          vin?: string | null
          zaloha?: number
          zaruka_spustena_od?: string | null
        }
        Update: {
          assignee_id?: string | null
          assignee_name?: string | null
          barva?: string | null
          cena_celkem_bez_dph?: number
          cena_celkem_s_dph?: number
          client_id?: string
          created_at?: string
          created_by?: string | null
          datum_dodani?: string | null
          datum_objednavky?: string
          id?: string
          invoice_number?: string | null
          line_items?: NonNullable<Json>
          model_verze?: string | null
          najete_km?: number | null
          notes?: string | null
          order_number?: string | null
          registrace_datum?: string | null
          rok_vyroby?: number | null
          rz?: string | null
          seller_signature_data?: string | null
          seller_signed_at?: string | null
          seller_signer_name?: string | null
          status?: string
          updated_at?: string
          vin?: string | null
          zaloha?: number
          zaruka_spustena_od?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "demo_orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      display_config: {
        Row: {
          buyout_duration_sec: number
          created_at: string
          feedback_duration_sec: number
          id: string
          lounge_duration_sec: number
          name: string
          show_buyout: boolean
          show_clock: boolean
          show_feedback: boolean
          show_lounge: boolean
          show_weather: boolean
          ticker_text: string | null
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyout_duration_sec?: number
          created_at?: string
          feedback_duration_sec?: number
          id?: string
          lounge_duration_sec?: number
          name: string
          show_buyout?: boolean
          show_clock?: boolean
          show_feedback?: boolean
          show_lounge?: boolean
          show_weather?: boolean
          ticker_text?: string | null
          token: string
          updated_at?: string
        }
        Update: {
          buyout_duration_sec?: number
          created_at?: string
          feedback_duration_sec?: number
          id?: string
          lounge_duration_sec?: number
          name?: string
          show_buyout?: boolean
          show_clock?: boolean
          show_feedback?: boolean
          show_lounge?: boolean
          show_weather?: boolean
          ticker_text?: string | null
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      display_news: {
        Row: {
          active: boolean
          body: string | null
          created_at: string
          id: string
          sort_order: number
          title: string
          updated_at: string
          valid_from: string | null
          valid_to: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body?: string | null
          created_at?: string
          id?: string
          sort_order?: number
          title: string
          updated_at?: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Update: {
          active?: boolean
          body?: string | null
          created_at?: string
          id?: string
          sort_order?: number
          title?: string
          updated_at?: string
          valid_from?: string | null
          valid_to?: string | null
        }
        Relationships: []
      }
      document_templates: {
        Row: {
          body: string
          created_at: string
          id: string
          key: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          key: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          key?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      evidence_orders: {
        Row: {
          assignee_id: string | null
          assignee_name: string | null
          cislo_zakazky: string | null
          complete_by: string | null
          created_at: string
          created_by: string | null
          den: string | null
          hodina: string | null
          id: string
          kdo_predava: string | null
          klient: string
          lokace: string | null
          montaze: string | null
          pickup_from: string | null
          poznamka: string | null
          stav: string
          termin_text: string | null
          updated_at: string
          vis: string | null
          vozidlo: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          assignee_name?: string | null
          cislo_zakazky?: string | null
          complete_by?: string | null
          created_at?: string
          created_by?: string | null
          den?: string | null
          hodina?: string | null
          id?: string
          kdo_predava?: string | null
          klient: string
          lokace?: string | null
          montaze?: string | null
          pickup_from?: string | null
          poznamka?: string | null
          stav?: string
          termin_text?: string | null
          updated_at?: string
          vis?: string | null
          vozidlo: string
        }
        Update: {
          assignee_id?: string | null
          assignee_name?: string | null
          cislo_zakazky?: string | null
          complete_by?: string | null
          created_at?: string
          created_by?: string | null
          den?: string | null
          hodina?: string | null
          id?: string
          kdo_predava?: string | null
          klient?: string
          lokace?: string | null
          montaze?: string | null
          pickup_from?: string | null
          poznamka?: string | null
          stav?: string
          termin_text?: string | null
          updated_at?: string
          vis?: string | null
          vozidlo?: string
        }
        Relationships: []
      }
      evidence_wash_assignments: {
        Row: {
          confirm_token: string
          decided_at: string | null
          id: string
          last_reminder_at: string | null
          order_id: string
          reminder_count: number
          sent_at: string
          status: string
          washer_id: string
        }
        ComputedFields: never
        Insert: {
          confirm_token?: string
          decided_at?: string | null
          id?: string
          last_reminder_at?: string | null
          order_id: string
          reminder_count?: number
          sent_at?: string
          status?: string
          washer_id: string
        }
        Update: {
          confirm_token?: string
          decided_at?: string | null
          id?: string
          last_reminder_at?: string | null
          order_id?: string
          reminder_count?: number
          sent_at?: string
          status?: string
          washer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evidence_wash_assignments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "evidence_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidence_wash_assignments_washer_id_fkey"
            columns: ["washer_id"]
            isOneToOne: false
            referencedRelation: "washers"
            referencedColumns: ["id"]
          },
        ]
      }
      logbook_entries: {
        Row: {
          created_at: string
          created_by: string | null
          created_by_name: string | null
          entry_date: string
          fuel_cost_czk: number | null
          fuel_liters: number | null
          id: string
          km_driven: number | null
          note: string | null
          odometer: number | null
          purpose: string | null
          receipt_path: string | null
          route: string | null
          updated_at: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          entry_date: string
          fuel_cost_czk?: number | null
          fuel_liters?: number | null
          id?: string
          km_driven?: number | null
          note?: string | null
          odometer?: number | null
          purpose?: string | null
          receipt_path?: string | null
          route?: string | null
          updated_at?: string
          vehicle_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          entry_date?: string
          fuel_cost_czk?: number | null
          fuel_liters?: number | null
          id?: string
          km_driven?: number | null
          note?: string | null
          odometer?: number | null
          purpose?: string | null
          receipt_path?: string | null
          route?: string | null
          updated_at?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "logbook_entries_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "logbook_vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      logbook_vehicles: {
        Row: {
          active: boolean
          body_number: string | null
          created_at: string
          created_by: string | null
          id: string
          responsible_person: string | null
          responsible_user_id: string | null
          spz: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body_number?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          responsible_person?: string | null
          responsible_user_id?: string | null
          spz?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          body_number?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          responsible_person?: string | null
          responsible_user_id?: string | null
          spz?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      photo_sets: {
        Row: {
          created_at: string
          created_by: string
          drive_folder_id: string
          id: string
          model: string | null
          photo_count: number
          status: string
          updated_at: string
          vin: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          drive_folder_id: string
          id?: string
          model?: string | null
          photo_count?: number
          status?: string
          updated_at?: string
          vin: string
        }
        Update: {
          created_at?: string
          created_by?: string
          drive_folder_id?: string
          id?: string
          model?: string | null
          photo_count?: number
          status?: string
          updated_at?: string
          vin?: string
        }
        Relationships: [
          {
            foreignKeyName: "photo_sets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      photo_settings: {
        Row: {
          root_folder_id: string | null
          root_folder_name: string | null
          singleton: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          root_folder_id?: string | null
          root_folder_name?: string | null
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          root_folder_id?: string | null
          root_folder_name?: string | null
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      pin_attempt_log: {
        Row: {
          attempted_at: string
          employee_id: string | null
          id: number
          ip: unknown
          success: boolean
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          employee_id?: string | null
          id?: number
          ip?: unknown
          success: boolean
        }
        Update: {
          attempted_at?: string
          employee_id?: string | null
          id?: number
          ip?: unknown
          success?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          approved: boolean
          created_at: string
          department: Database["public"]["Enums"]["app_department"] | null
          email: string | null
          full_name: string | null
          id: string
          is_department_head: boolean
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          created_at?: string
          department?: Database["public"]["Enums"]["app_department"] | null
          email?: string | null
          full_name?: string | null
          id: string
          is_department_head?: boolean
        }
        Update: {
          approved?: boolean
          created_at?: string
          department?: Database["public"]["Enums"]["app_department"] | null
          email?: string | null
          full_name?: string | null
          id?: string
          is_department_head?: boolean
        }
        Relationships: []
      }
      profit_extras: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          kind: string
          month: number
          poznamka: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          month: number
          poznamka?: string | null
          year: number
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          month?: number
          poznamka?: string | null
          year?: number
        }
        Relationships: []
      }
      profit_sales: {
        Row: {
          bonus: number | null
          bonus_mesicni: number | null
          bonus_mimoradny: number | null
          counts: boolean
          created_at: string
          created_by: string | null
          ddg: boolean
          dobropisy: number | null
          doplnkove: number | null
          faktura: number | null
          gap: number | null
          gap_ano: boolean | null
          id: string
          kanal: string | null
          leasing: number | null
          leasing_spolecnost: string | null
          model: string | null
          month: number
          naklady: number | null
          nenarokove: number | null
          participace: number | null
          poradi: number | null
          poznamka: string | null
          prihlaseno: boolean | null
          prispevek_asistent: number | null
          prodej: number | null
          prodejce: string | null
          provize: number | null
          reg_month: number | null
          sleva: number | null
          updated_at: string
          vis: string | null
          year: number
          zakaznik: string | null
        }
        ComputedFields: never
        Insert: {
          bonus?: number | null
          bonus_mesicni?: number | null
          bonus_mimoradny?: number | null
          counts?: boolean
          created_at?: string
          created_by?: string | null
          ddg?: boolean
          dobropisy?: number | null
          doplnkove?: number | null
          faktura?: number | null
          gap?: number | null
          gap_ano?: boolean | null
          id?: string
          kanal?: string | null
          leasing?: number | null
          leasing_spolecnost?: string | null
          model?: string | null
          month: number
          naklady?: number | null
          nenarokove?: number | null
          participace?: number | null
          poradi?: number | null
          poznamka?: string | null
          prihlaseno?: boolean | null
          prispevek_asistent?: number | null
          prodej?: number | null
          prodejce?: string | null
          provize?: number | null
          reg_month?: number | null
          sleva?: number | null
          updated_at?: string
          vis?: string | null
          year: number
          zakaznik?: string | null
        }
        Update: {
          bonus?: number | null
          bonus_mesicni?: number | null
          bonus_mimoradny?: number | null
          counts?: boolean
          created_at?: string
          created_by?: string | null
          ddg?: boolean
          dobropisy?: number | null
          doplnkove?: number | null
          faktura?: number | null
          gap?: number | null
          gap_ano?: boolean | null
          id?: string
          kanal?: string | null
          leasing?: number | null
          leasing_spolecnost?: string | null
          model?: string | null
          month?: number
          naklady?: number | null
          nenarokove?: number | null
          participace?: number | null
          poradi?: number | null
          poznamka?: string | null
          prihlaseno?: boolean | null
          prispevek_asistent?: number | null
          prodej?: number | null
          prodejce?: string | null
          provize?: number | null
          reg_month?: number | null
          sleva?: number | null
          updated_at?: string
          vis?: string | null
          year?: number
          zakaznik?: string | null
        }
        Relationships: []
      }
      profit_targets: {
        Row: {
          month: number
          target: number
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          month: number
          target?: number
          updated_at?: string
          year: number
        }
        Update: {
          month?: number
          target?: number
          updated_at?: string
          year?: number
        }
        Relationships: []
      }
      purchases: {
        Row: {
          amount: number | null
          amount_net: number | null
          created_at: string
          currency: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          description: string | null
          id: string
          requested_by: string | null
          status: Database["public"]["Enums"]["approval_status"]
          supplier_id: string | null
          title: string
          updated_at: string
          vat_rate: number
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          amount_net?: number | null
          created_at?: string
          currency?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          description?: string | null
          id?: string
          requested_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          supplier_id?: string | null
          title: string
          updated_at?: string
          vat_rate?: number
        }
        Update: {
          amount?: number | null
          amount_net?: number | null
          created_at?: string
          currency?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          description?: string | null
          id?: string
          requested_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          supplier_id?: string | null
          title?: string
          updated_at?: string
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchases_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      slides: {
        Row: {
          active: boolean
          body: string | null
          created_at: string
          duration_sec: number
          id: string
          image_url: string | null
          kind: string
          payload: NonNullable<Json>
          sort_order: number
          subtitle: string | null
          title: string | null
          transition: string
          type: string
          updated_at: string
          valid_from: string | null
          valid_to: string | null
          weight: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body?: string | null
          created_at?: string
          duration_sec?: number
          id?: string
          image_url?: string | null
          kind?: string
          payload?: NonNullable<Json>
          sort_order?: number
          subtitle?: string | null
          title?: string | null
          transition?: string
          type?: string
          updated_at?: string
          valid_from?: string | null
          valid_to?: string | null
          weight?: number
        }
        Update: {
          active?: boolean
          body?: string | null
          created_at?: string
          duration_sec?: number
          id?: string
          image_url?: string | null
          kind?: string
          payload?: NonNullable<Json>
          sort_order?: number
          subtitle?: string | null
          title?: string | null
          transition?: string
          type?: string
          updated_at?: string
          valid_from?: string | null
          valid_to?: string | null
          weight?: number
        }
        Relationships: []
      }
      suppliers: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          dic: string | null
          email: string | null
          ico: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          requested_by: string | null
          status: Database["public"]["Enums"]["approval_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          dic?: string | null
          email?: string | null
          ico?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          requested_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          dic?: string | null
          email?: string | null
          ico?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          requested_by?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      task_attachments: {
        Row: {
          content_type: string | null
          created_at: string
          file_name: string
          id: string
          size_bytes: number | null
          storage_path: string
          task_id: string
          uploader_id: string
          uploader_name: string | null
        }
        ComputedFields: never
        Insert: {
          content_type?: string | null
          created_at?: string
          file_name: string
          id?: string
          size_bytes?: number | null
          storage_path: string
          task_id: string
          uploader_id: string
          uploader_name?: string | null
        }
        Update: {
          content_type?: string | null
          created_at?: string
          file_name?: string
          id?: string
          size_bytes?: number | null
          storage_path?: string
          task_id?: string
          uploader_id?: string
          uploader_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_attachments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          author_id: string
          author_name: string | null
          body: string
          created_at: string
          id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_name?: string | null
          body: string
          created_at?: string
          id?: string
          task_id: string
        }
        Update: {
          author_id?: string
          author_name?: string | null
          body?: string
          created_at?: string
          id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_participants: {
        Row: {
          created_at: string
          id: string
          role: string
          task_id: string
          user_id: string
          user_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: string
          task_id: string
          user_id: string
          user_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
          task_id?: string
          user_id?: string
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_participants_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee_id: string | null
          assignee_name: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          creator_name: string | null
          description: string | null
          due_date: string | null
          id: string
          last_activity_at: string
          last_activity_by: string | null
          last_recurrence_at: string | null
          overdue_notified_at: string | null
          priority: string
          recurrence: string | null
          recurrence_parent_id: string | null
          recurrence_until: string | null
          reminder_24h_sent_at: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          assignee_name?: string | null
          completed_at?: string | null
          created_at?: string
          created_by: string
          creator_name?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          last_activity_at?: string
          last_activity_by?: string | null
          last_recurrence_at?: string | null
          overdue_notified_at?: string | null
          priority?: string
          recurrence?: string | null
          recurrence_parent_id?: string | null
          recurrence_until?: string | null
          reminder_24h_sent_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          assignee_name?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          creator_name?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          last_activity_at?: string
          last_activity_by?: string | null
          last_recurrence_at?: string | null
          overdue_notified_at?: string | null
          priority?: string
          recurrence?: string | null
          recurrence_parent_id?: string | null
          recurrence_until?: string | null
          reminder_24h_sent_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_recurrence_parent_id_fkey"
            columns: ["recurrence_parent_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tv_feedback: {
        Row: {
          contact: string | null
          created_at: string
          id: string
          message: string
          name: string | null
          token: string | null
        }
        ComputedFields: never
        Insert: {
          contact?: string | null
          created_at?: string
          id?: string
          message: string
          name?: string | null
          token?: string | null
        }
        Update: {
          contact?: string | null
          created_at?: string
          id?: string
          message?: string
          name?: string | null
          token?: string | null
        }
        Relationships: []
      }
      user_modules: {
        Row: {
          created_at: string
          id: string
          module: Database["public"]["Enums"]["app_module"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          module: Database["public"]["Enums"]["app_module"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          module?: Database["public"]["Enums"]["app_module"]
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehicle_intake_settings: {
        Row: {
          root_folder_id: string | null
          root_folder_name: string | null
          singleton: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          root_folder_id?: string | null
          root_folder_name?: string | null
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          root_folder_id?: string | null
          root_folder_name?: string | null
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      vehicle_intakes: {
        Row: {
          created_at: string
          created_by: string
          drive_folder_id: string
          id: string
          model: string | null
          photo_count: number
          status: string
          updated_at: string
          vin: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          drive_folder_id: string
          id?: string
          model?: string | null
          photo_count?: number
          status?: string
          updated_at?: string
          vin: string
        }
        Update: {
          created_at?: string
          created_by?: string
          drive_folder_id?: string
          id?: string
          model?: string | null
          photo_count?: number
          status?: string
          updated_at?: string
          vin?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_intakes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      vykup_photos: {
        Row: {
          content_type: string | null
          created_at: string
          defect_note: string | null
          file_name: string
          has_defect: boolean
          id: string
          size_bytes: number
          storage_path: string
          updated_at: string
          uploader_id: string | null
          uploader_name: string | null
          vykup_id: string
        }
        ComputedFields: never
        Insert: {
          content_type?: string | null
          created_at?: string
          defect_note?: string | null
          file_name: string
          has_defect?: boolean
          id?: string
          size_bytes?: number
          storage_path: string
          updated_at?: string
          uploader_id?: string | null
          uploader_name?: string | null
          vykup_id: string
        }
        Update: {
          content_type?: string | null
          created_at?: string
          defect_note?: string | null
          file_name?: string
          has_defect?: boolean
          id?: string
          size_bytes?: number
          storage_path?: string
          updated_at?: string
          uploader_id?: string | null
          uploader_name?: string | null
          vykup_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vykup_photos_vykup_id_fkey"
            columns: ["vykup_id"]
            isOneToOne: false
            referencedRelation: "vykupy"
            referencedColumns: ["id"]
          },
        ]
      }
      vykupy: {
        Row: {
          assignee_id: string | null
          assignee_name: string | null
          barva: string | null
          created_at: string
          created_by: string | null
          datum_vykupu: string | null
          external_priced_amount: number | null
          external_priced_at: string | null
          external_priced_by: string | null
          follow_up_at: string | null
          follow_up_notified_at: string | null
          id: string
          internal_priced_amount: number | null
          internal_priced_at: string | null
          internal_priced_by_name: string | null
          internal_priced_by_user_id: string | null
          klient: string
          model: string
          naceneno_od: number | null
          naklady: number
          naklady_popis: string | null
          new_in_cz: boolean | null
          owner_expectation_czk: number | null
          pocet_km: number | null
          poznamka: string | null
          prodano_za: number | null
          provize_vyplacena: boolean
          provize_vyplacena_at: string | null
          rok_vyroby: number | null
          service_history: boolean | null
          stav: string
          stav_changed_at: string
          telefon: string | null
          vykoupeno_za: number | null
          zdroj: string | null
          znacka: string
          zpracoval: string | null
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          assignee_name?: string | null
          barva?: string | null
          created_at?: string
          created_by?: string | null
          datum_vykupu?: string | null
          external_priced_amount?: number | null
          external_priced_at?: string | null
          external_priced_by?: string | null
          follow_up_at?: string | null
          follow_up_notified_at?: string | null
          id?: string
          internal_priced_amount?: number | null
          internal_priced_at?: string | null
          internal_priced_by_name?: string | null
          internal_priced_by_user_id?: string | null
          klient: string
          model: string
          naceneno_od?: number | null
          naklady?: number
          naklady_popis?: string | null
          new_in_cz?: boolean | null
          owner_expectation_czk?: number | null
          pocet_km?: number | null
          poznamka?: string | null
          prodano_za?: number | null
          provize_vyplacena?: boolean
          provize_vyplacena_at?: string | null
          rok_vyroby?: number | null
          service_history?: boolean | null
          stav?: string
          stav_changed_at?: string
          telefon?: string | null
          vykoupeno_za?: number | null
          zdroj?: string | null
          znacka: string
          zpracoval?: string | null
        }
        Update: {
          assignee_id?: string | null
          assignee_name?: string | null
          barva?: string | null
          created_at?: string
          created_by?: string | null
          datum_vykupu?: string | null
          external_priced_amount?: number | null
          external_priced_at?: string | null
          external_priced_by?: string | null
          follow_up_at?: string | null
          follow_up_notified_at?: string | null
          id?: string
          internal_priced_amount?: number | null
          internal_priced_at?: string | null
          internal_priced_by_name?: string | null
          internal_priced_by_user_id?: string | null
          klient?: string
          model?: string
          naceneno_od?: number | null
          naklady?: number
          naklady_popis?: string | null
          new_in_cz?: boolean | null
          owner_expectation_czk?: number | null
          pocet_km?: number | null
          poznamka?: string | null
          prodano_za?: number | null
          provize_vyplacena?: boolean
          provize_vyplacena_at?: string | null
          rok_vyroby?: number | null
          service_history?: boolean | null
          stav?: string
          stav_changed_at?: string
          telefon?: string | null
          vykoupeno_za?: number | null
          zdroj?: string | null
          znacka?: string
          zpracoval?: string | null
        }
        Relationships: []
      }
      washers: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          email: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      work_report_entries: {
        Row: {
          activity: string
          created_at: string
          id: string
          minutes: number
          user_id: string
          work_date: string
        }
        ComputedFields: never
        Insert: {
          activity: string
          created_at?: string
          id?: string
          minutes: number
          user_id: string
          work_date: string
        }
        Update: {
          activity?: string
          created_at?: string
          id?: string
          minutes?: number
          user_id?: string
          work_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_report_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_approve_attendance: { Args: { _uid: string }; Returns: boolean }
      can_supervise_deal: { Args: { _owner_id: string }; Returns: boolean }
      can_supervise_user: {
        Args: {
          _module: Database["public"]["Enums"]["app_module"]
          _target: string
        }
        Returns: boolean
      }
      can_use_photos: { Args: Record<PropertyKey, never>; Returns: boolean }
      can_use_vehicle_intake: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_use_work_reports: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      get_attendance_pin_pepper: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_cron_auth_secret: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_storage_usage: {
        Args: Record<PropertyKey, never>
        Returns: {
          db_bytes: number
          files_bytes: number
        }[]
      }
      has_module: {
        Args: {
          _module: Database["public"]["Enums"]["app_module"]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_approved_user: { Args: { _uid: string }; Returns: boolean }
      is_department_head_user: { Args: { _uid: string }; Returns: boolean }
      is_dept_head_of: {
        Args: { _head: string; _requester: string }
        Returns: boolean
      }
      is_external_vykup_user: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_task_participant: {
        Args: { _task_id: string; _uid: string }
        Returns: boolean
      }
      next_demo_invoice_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      read_vykupy_scoped: { Args: { _id?: string }; Returns: Json[] }
      save_external_vykup_pricing: {
        Args: { _amount: number; _at: string; _by: string; _id: string }
        Returns: string
      }
      save_external_vykup_pricing_input: {
        Args: { _id: string; _values: Json }
        Returns: string
      }
      set_employee_pin: {
        Args: { _employee_id: string; _pin: string }
        Returns: undefined
      }
      verify_employee_pin_v2: {
        Args: { _ip?: unknown; _pin: string }
        Returns: {
          employee_id: string
          name: string
          retry_after_seconds: number
          status: string
        }[]
      }
    }
    Enums: {
      app_department: "vedeni" | "obchod" | "servis" | "nahradni_dily"
      app_module:
        | "claims"
        | "vykupy"
        | "users"
        | "approvals"
        | "dashboard"
        | "vykupy_external"
        | "dochazka"
        | "defects"
        | "deals"
        | "logbook"
        | "tasks"
        | "demo_orders"
        | "evidence_zakazek"
        | "cleaning"
        | "zisky"
        | "work_reports"
        | "photos"
        | "vehicle_intake"
      app_role: "admin" | "employee"
      approval_status: "pending" | "approved" | "rejected"
      claim_status:
        | "new"
        | "in_progress"
        | "closed"
        | "in_repair"
        | "waiting_vat"
        | "done"
      deletion_status: "pending" | "approved" | "rejected"
      dochazka_absence_status: "pending" | "approved" | "rejected"
      dochazka_absence_type:
        | "dovolena"
        | "nemoc"
        | "lekar"
        | "neplacene_volno"
        | "jine"
      dochazka_notification_type:
        | "late_arrival"
        | "shift_ending"
        | "no_show"
        | "absence_pending"
        | "absence_resolved"
        | "custom"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_department: ["vedeni", "obchod", "servis", "nahradni_dily"],
      app_module: [
        "claims",
        "vykupy",
        "users",
        "approvals",
        "dashboard",
        "vykupy_external",
        "dochazka",
        "defects",
        "deals",
        "logbook",
        "tasks",
        "demo_orders",
        "evidence_zakazek",
        "cleaning",
        "zisky",
        "work_reports",
        "photos",
        "vehicle_intake",
      ],
      app_role: ["admin", "employee"],
      approval_status: ["pending", "approved", "rejected"],
      claim_status: [
        "new",
        "in_progress",
        "closed",
        "in_repair",
        "waiting_vat",
        "done",
      ],
      deletion_status: ["pending", "approved", "rejected"],
      dochazka_absence_status: ["pending", "approved", "rejected"],
      dochazka_absence_type: [
        "dovolena",
        "nemoc",
        "lekar",
        "neplacene_volno",
        "jine",
      ],
      dochazka_notification_type: [
        "late_arrival",
        "shift_ending",
        "no_show",
        "absence_pending",
        "absence_resolved",
        "custom",
      ],
    },
  },
} as const
