import { useState, useRef, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import {
  UserCircle,
  Lock,
  Eye,
  EyeOff,
  Monitor,
  AlertTriangle,
  Loader2,
  Check,
  Phone,
  Camera,
  Save,
  Smartphone,
  Globe,
} from "lucide-react"
import { useAuthStore } from "@/store/authStore"
import { supabase } from "@/lib/supabase"
import { updateProfile, uploadAvatar, deleteUserAccount } from "@/lib/api/profiles"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Select } from "@/components/ui/select"
import { Avatar } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { ConfirmModal } from "@/components/common/ConfirmModal"
import { PageTransition } from "@/components/common/PageTransition"
import { toast } from "@/components/ui/use-toast"
import type { Profile } from "@/types/database.types"

const personalInfoSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),
  email: z.string().optional(),
  phoneNumber: z
    .string()
    .regex(/^\+?[0-9]{9,15}$/, "Invalid phone number")
    .or(z.literal("")),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
  addressLine1: z.string().optional(),
  addressLine2: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  postalCode: z.string().optional(),
})

type PersonalInfoData = z.infer<typeof personalInfoSchema>

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8)
      .regex(
        /(?=.*[A-Z])(?=.*[0-9])/,
        "Must contain at least one uppercase letter and one number",
      ),
    confirmNewPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "Passwords do not match",
    path: ["confirmNewPassword"],
  })

type PasswordData = z.infer<typeof passwordSchema>

const GENDER_OPTIONS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
]

const NOTIFICATION_TYPES = [
  { key: "loan_status_updates", label: "Loan status updates" },
  { key: "payment_reminders", label: "Payment reminders" },
  { key: "payment_overdue_alerts", label: "Payment overdue alerts" },
  { key: "kyc_status_updates", label: "KYC status updates" },
  { key: "new_loan_offers", label: "New loan offers" },
  { key: "document_decisions", label: "Document decisions" },
] as const

function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
}

function personalInfoToProfile(data: PersonalInfoData): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    if (key === "email") continue
    result[camelToSnake(key)] = value === "" ? null : value
  }
  result.updated_at = new Date().toISOString()
  return result
}

export default function ProfilePage() {
  const { user, profile, setProfile } = useAuthStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [tab, setTab] = useState("personal-info")

  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordUpdating, setPasswordUpdating] = useState(false)

  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState("")
  const [deleting, setDeleting] = useState(false)

  const [prefsSaved, setPrefsSaved] = useState(false)

  const personalInfoForm = useForm<PersonalInfoData>({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: user?.email ?? "",
      phoneNumber: "",
      dateOfBirth: "",
      gender: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      country: "",
      postalCode: "",
    },
  })

  useEffect(() => {
    if (profile) {
      personalInfoForm.reset({
        firstName: profile.first_name ?? "",
        lastName: profile.last_name ?? "",
        email: user?.email ?? profile.email ?? "",
        phoneNumber: profile.phone_number ?? "",
        dateOfBirth: profile.date_of_birth ?? "",
        gender: profile.gender ?? "",
        addressLine1: profile.address_line1 ?? "",
        addressLine2: profile.address_line2 ?? "",
        city: profile.city ?? "",
        country: profile.country ?? "",
        postalCode: profile.postal_code ?? "",
      })
    }
  }, [profile?.id])

  const passwordForm = useForm<PasswordData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  })

  const [savingPersonalInfo, setSavingPersonalInfo] = useState(false)

  const onSavePersonalInfo = async (data: PersonalInfoData) => {
    if (!user) return
    setSavingPersonalInfo(true)
    try {
      await updateProfile(user.id, personalInfoToProfile(data))
      setProfile({
        ...profile,
        ...personalInfoToProfile(data),
      } as Profile)
      toast({
        title: "Profile updated",
        description: "Your changes have been saved.",
        variant: "success",
      })
    } catch {
      toast({
        title: "Error",
        description: "Failed to save changes. Please try again.",
        variant: "destructive",
      })
    } finally {
      setSavingPersonalInfo(false)
    }
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"]
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a JPEG, PNG, or WebP image.",
        variant: "destructive",
      })
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Maximum file size is 2MB.",
        variant: "destructive",
      })
      return
    }

    setAvatarUploading(true)
    try {
      const url = await uploadAvatar(user.id, file)
      setProfile({ ...profile, avatar_url: url } as Profile)
      toast({ title: "Photo updated", variant: "success" })
    } catch {
      toast({
        title: "Upload failed",
        description: "Could not upload avatar.",
        variant: "destructive",
      })
    } finally {
      setAvatarUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const onUpdatePassword = async (data: PasswordData) => {
    setPasswordUpdating(true)
    try {
      const { error } = await supabase.auth.updateUser({
        password: data.newPassword,
      })
      if (error) throw error
      toast({ title: "Password updated successfully", variant: "success" })
      passwordForm.reset()
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update password."
      if (
        message.toLowerCase().includes("password") &&
        (message.toLowerCase().includes("invalid") ||
          message.toLowerCase().includes("incorrect"))
      ) {
        toast({ title: "Current password incorrect", variant: "destructive" })
      } else {
        toast({
          title: "Error",
          description: message,
          variant: "destructive",
        })
      }
    } finally {
      setPasswordUpdating(false)
    }
  }

  const toggleNotification = async (key: string, value: boolean) => {
    if (!user || !profile) return
    const currentPrefs = profile.notification_preferences ?? {}
    const newPrefs = { ...currentPrefs, [key]: value }
    try {
      await updateProfile(user.id, { notification_preferences: newPrefs })
      setProfile({ ...profile, notification_preferences: newPrefs } as Profile)
      setPrefsSaved(true)
      setTimeout(() => setPrefsSaved(false), 2000)
    } catch {
      toast({
        title: "Error",
        description: "Failed to save preference.",
        variant: "destructive",
      })
    }
  }

  const signOutOthers = async () => {
    try {
      const { error } = await supabase.auth.signOut({ scope: "others" })
      if (error) throw error
      toast({
        title: "Signed out",
        description: "All other devices have been signed out.",
        variant: "success",
      })
    } catch {
      toast({
        title: "Error",
        description: "Failed to sign out other devices.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteAccount = async () => {
    if (!user) return
    setDeleting(true)
    try {
      await deleteUserAccount(user.id)
      await supabase.auth.signOut()
      useAuthStore.getState().logout()
      window.location.href = "/"
    } catch {
      toast({
        title: "Error",
        description: "Failed to delete account. Please contact support.",
        variant: "destructive",
      })
      setDeleting(false)
    }
  }

  const deviceType = /Mobi|Android/i.test(navigator.userAgent)
    ? "Mobile device"
    : "Desktop browser"
  const notificationPrefs = profile?.notification_preferences ?? {}

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <UserCircle className="h-8 w-8 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">
            Profile & Settings
          </h1>
        </div>

        <Tabs value={tab} onValueChange={setTab} crossfade>
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="personal-info">Personal Info</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="preferences">Preferences</TabsTrigger>
            <TabsTrigger value="danger-zone">Danger Zone</TabsTrigger>
          </TabsList>

          <TabsContent value="personal-info">
            <form
              onSubmit={personalInfoForm.handleSubmit(onSavePersonalInfo)}
              className="space-y-6"
            >
              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <Avatar
                      src={profile?.avatar_url}
                      fallback={`${profile?.first_name?.[0] ?? ""}${profile?.last_name?.[0] ?? ""}`}
                      size={80}
                    />
                    <div className="flex flex-col items-center sm:items-start gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={avatarUploading}
                      >
                        {avatarUploading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Camera className="h-4 w-4" />
                        )}
                        {avatarUploading ? "Uploading..." : "Change Photo"}
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        JPEG, PNG or WebP. Max 2MB.
                      </p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleAvatarChange}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Personal Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name</Label>
                      <Input
                        id="firstName"
                        {...personalInfoForm.register("firstName")}
                        hasError={
                          !!personalInfoForm.formState.errors.firstName
                        }
                      />
                      {personalInfoForm.formState.errors.firstName && (
                        <p className="text-xs text-destructive">
                          {personalInfoForm.formState.errors.firstName.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input
                        id="lastName"
                        {...personalInfoForm.register("lastName")}
                        hasError={!!personalInfoForm.formState.errors.lastName}
                      />
                      {personalInfoForm.formState.errors.lastName && (
                        <p className="text-xs text-destructive">
                          {personalInfoForm.formState.errors.lastName.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      {...personalInfoForm.register("email")}
                      disabled
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phoneNumber">Phone Number</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="phoneNumber"
                        className="pl-9"
                        {...personalInfoForm.register("phoneNumber")}
                        hasError={
                          !!personalInfoForm.formState.errors.phoneNumber
                        }
                      />
                    </div>
                    {personalInfoForm.formState.errors.phoneNumber && (
                      <p className="text-xs text-destructive">
                        {
                          personalInfoForm.formState.errors.phoneNumber
                            .message
                        }
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="dateOfBirth">Date of Birth</Label>
                      <Input
                        id="dateOfBirth"
                        type="date"
                        {...personalInfoForm.register("dateOfBirth")}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="gender">Gender</Label>
                      <Select
                        id="gender"
                        options={GENDER_OPTIONS}
                        placeholder="Select gender"
                        {...personalInfoForm.register("gender")}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Address</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="addressLine1">Address Line 1</Label>
                    <Input
                      id="addressLine1"
                      {...personalInfoForm.register("addressLine1")}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="addressLine2">Address Line 2</Label>
                    <Input
                      id="addressLine2"
                      {...personalInfoForm.register("addressLine2")}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        {...personalInfoForm.register("city")}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="country">Country</Label>
                      <Input
                        id="country"
                        {...personalInfoForm.register("country")}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="postalCode">Postal Code</Label>
                    <Input
                      id="postalCode"
                      {...personalInfoForm.register("postalCode")}
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="sm:w-auto w-full">
                <Button
                  type="submit"
                  className="w-full sm:w-auto"
                  disabled={savingPersonalInfo}
                >
                  {savingPersonalInfo ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {savingPersonalInfo ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="security">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Change Password</CardTitle>
                </CardHeader>
                <CardContent>
                  <form
                    onSubmit={passwordForm.handleSubmit(onUpdatePassword)}
                    className="space-y-4"
                  >
                    <div className="space-y-2">
                      <Label htmlFor="currentPassword">
                        Current Password
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="currentPassword"
                          type={showCurrentPassword ? "text" : "password"}
                          className="pl-9 pr-9"
                          {...passwordForm.register("currentPassword")}
                          hasError={
                            !!passwordForm.formState.errors.currentPassword
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowCurrentPassword(!showCurrentPassword)
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          tabIndex={-1}
                        >
                          {showCurrentPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {passwordForm.formState.errors.currentPassword && (
                        <p className="text-xs text-destructive">
                          {
                            passwordForm.formState.errors.currentPassword
                              .message
                          }
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="newPassword">New Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="newPassword"
                          type={showNewPassword ? "text" : "password"}
                          className="pl-9 pr-9"
                          {...passwordForm.register("newPassword")}
                          hasError={
                            !!passwordForm.formState.errors.newPassword
                          }
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          tabIndex={-1}
                        >
                          {showNewPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {passwordForm.formState.errors.newPassword && (
                        <p className="text-xs text-destructive">
                          {passwordForm.formState.errors.newPassword.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirmNewPassword">
                        Confirm New Password
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="confirmNewPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          className="pl-9 pr-9"
                          {...passwordForm.register("confirmNewPassword")}
                          hasError={
                            !!passwordForm.formState.errors
                              .confirmNewPassword
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          tabIndex={-1}
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {passwordForm.formState.errors.confirmNewPassword && (
                        <p className="text-xs text-destructive">
                          {
                            passwordForm.formState.errors.confirmNewPassword
                              .message
                          }
                        </p>
                      )}
                    </div>

                    <Button type="submit" disabled={passwordUpdating}>
                      {passwordUpdating ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : null}
                      {passwordUpdating ? "Updating..." : "Update Password"}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Separator />

              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Monitor className="h-5 w-5 text-muted-foreground" />
                    <CardTitle>Active Sessions</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="flex items-center gap-3">
                      <Smartphone className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{deviceType}</p>
                        <p className="text-xs text-muted-foreground">
                          {navigator.platform || "Unknown"}
                        </p>
                      </div>
                    </div>
                    <Badge variant="success">Current session</Badge>
                  </div>

                  <Button
                    variant="outline"
                    className="hover:border-destructive hover:text-destructive"
                    onClick={signOutOthers}
                  >
                    <Globe className="h-4 w-4" />
                    Sign out all other devices
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="preferences">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Notify me about...</CardTitle>
                    {prefsSaved && (
                      <span className="flex items-center gap-1 text-xs text-success animate-fade-in-up">
                        <Check className="h-3 w-3" />
                        Saved
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {NOTIFICATION_TYPES.map(({ key, label }) => (
                    <div
                      key={key}
                      className="flex items-center justify-between"
                    >
                      <Label
                        htmlFor={`notif-${key}`}
                        className="cursor-pointer"
                      >
                        {label}
                      </Label>
                      <Switch
                        id={`notif-${key}`}
                        checked={notificationPrefs[key] ?? true}
                        onCheckedChange={(checked) =>
                          toggleNotification(key, checked)
                        }
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Separator />

              <Card>
                <CardHeader>
                  <CardTitle>Language</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select
                      id="language"
                      value="en"
                      options={[
                        { value: "en", label: "English" },
                        { value: "es", label: "Spanish", disabled: true },
                        { value: "fr", label: "French", disabled: true },
                        { value: "de", label: "German", disabled: true },
                      ]}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="danger-zone">
            <Card className="border-destructive/50">
              <CardHeader>
                <div className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-5 w-5" />
                  <CardTitle className="text-destructive">
                    Delete Account
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  This will permanently delete your account and all associated
                  data. This action cannot be undone.
                </p>
                <Button
                  variant="outline"
                  className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  onClick={() => setDeleteModalOpen(true)}
                >
                  <AlertTriangle className="h-4 w-4" />
                  Delete My Account
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <ConfirmModal
          open={deleteModalOpen}
          onClose={() => {
            setDeleteModalOpen(false)
            setDeleteConfirmText("")
          }}
          onConfirm={handleDeleteAccount}
          title="Are you absolutely sure?"
          description='Type "DELETE" to confirm'
          confirmLabel="Yes, delete my account"
          variant="destructive"
          loading={deleting}
          confirmDisabled={deleteConfirmText !== "DELETE"}
        >
          <Input
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder='Type "DELETE"'
            className="mt-2"
          />
        </ConfirmModal>
      </div>
    </PageTransition>
  )
}
