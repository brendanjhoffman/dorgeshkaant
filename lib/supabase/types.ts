
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "boards": {
                  Row: {
                    "created_at": string,"height": number | null,"host_id": string,"id": string,"kind": string,"name": string,"size": number | null,"teams_locked": boolean,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"height"?: number | null,"host_id": string,"id"?: string,"kind": string,"name": string,"size"?: never,"teams_locked"?: boolean,"width"?: number | null
                  }
                  Update: {
                    "created_at"?: string,"height"?: number | null,"host_id"?: string,"id"?: string,"kind"?: string,"name"?: string,"size"?: never,"teams_locked"?: boolean,"width"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"invites": {
                  Row: {
                    "board_id": string,"code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board_id": string,"code": string
                  }
                  Update: {
                    "board_id"?: string,"code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invites_board_id_fkey"
      columns: ["board_id"]
isOneToOne: true
      referencedRelation: "boards"
      referencedColumns: ["id"]
    }
                  ]
                },"jumps": {
                  Row: {
                    "board_id": string,"from_position": number,"id": string,"to_position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "board_id": string,"from_position": number,"id"?: string,"to_position": number
                  }
                  Update: {
                    "board_id"?: string,"from_position"?: number,"id"?: string,"to_position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "jumps_board_id_fkey"
      columns: ["board_id"]
isOneToOne: false
      referencedRelation: "boards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "jumps_board_id_from_position_fkey"
      columns: ["board_id","from_position"]
isOneToOne: true
      referencedRelation: "tiles"
      referencedColumns: ["board_id","position"]
    },{
      foreignKeyName: "jumps_board_id_to_position_fkey"
      columns: ["board_id","to_position"]
isOneToOne: true
      referencedRelation: "tiles"
      referencedColumns: ["board_id","position"]
    }
                  ]
                },"players": {
                  Row: {
                    "board_id": string,"id": string,"joined_at": string,"rsn": string,"team_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board_id": string,"id"?: string,"joined_at"?: string,"rsn": string,"team_id": string,"user_id": string
                  }
                  Update: {
                    "board_id"?: string,"id"?: string,"joined_at"?: string,"rsn"?: string,"team_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "players_board_id_fkey"
      columns: ["board_id"]
isOneToOne: false
      referencedRelation: "boards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "players_team_id_board_id_fkey"
      columns: ["team_id","board_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id","board_id"]
    }
                  ]
                },"teams": {
                  Row: {
                    "board_id": string,"created_at": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board_id": string,"created_at"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "board_id"?: string,"created_at"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "teams_board_id_fkey"
      columns: ["board_id"]
isOneToOne: false
      referencedRelation: "boards"
      referencedColumns: ["id"]
    }
                  ]
                },"tiles": {
                  Row: {
                    "board_id": string,"description": string,"position": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board_id": string,"description"?: string,"position": number,"title"?: string
                  }
                  Update: {
                    "board_id"?: string,"description"?: string,"position"?: number,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tiles_board_id_fkey"
      columns: ["board_id"]
isOneToOne: false
      referencedRelation: "boards"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_jump":
{ Args: { "board": string,"from_tile": number,"to_tile": number }; Returns: undefined
                           },
"create_bingo_board":
{ Args: { "board_height": number,"board_name": string,"board_width": number,"team_names": (string)[] }; Returns: string
                           },
"create_board":
{ Args: { "board_name": string,"board_size": number,"team_names": (string)[] }; Returns: string
                           },
"create_chutes_board":
{ Args: { "board_length": number,"board_name": string,"team_names": (string)[] }; Returns: string
                           },
"get_invite":
{ Args: { "invite_code": string }; Returns: Json
                           },
"join_board":
{ Args: { "invite_code": string,"player_name": string,"team": string }; Returns: string
                           },
"replace_invite":
{ Args: { "board": string }; Returns: string
                           },
"switch_team":
{ Args: { "board": string,"team": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
