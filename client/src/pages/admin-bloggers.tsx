import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Pencil, Trash2, Plus, Users } from 'lucide-react';

const bloggerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  country: z.string().min(1, 'Country is required'),
  bio: z.string().optional(),
  profileImage: z.string().optional(),
});

type BloggerFormData = z.infer<typeof bloggerSchema>;

interface Blogger {
  id: string;
  name: string;
  country: string;
  bio?: string;
  profileImage?: string;
  isActive: boolean;
}

export default function AdminBloggersPage() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const form = useForm<BloggerFormData>({
    resolver: zodResolver(bloggerSchema),
    defaultValues: {
      name: '',
      country: '',
      bio: '',
      profileImage: '',
    }
  });

  const { data: bloggers = [], isLoading } = useQuery<Blogger[]>({
    queryKey: ['/api/bloggers'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/bloggers');
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: BloggerFormData) => {
      const res = await apiRequest('POST', '/api/bloggers', data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Blogger added successfully' });
      queryClient.invalidateQueries({ queryKey: ['/api/bloggers'] });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to add blogger', variant: 'destructive' });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data: BloggerFormData) => {
      if (!editingId) return Promise.reject('No blogger ID');
      const res = await apiRequest('PATCH', `/api/bloggers/${editingId}`, data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Blogger updated successfully' });
      queryClient.invalidateQueries({ queryKey: ['/api/bloggers'] });
      setIsDialogOpen(false);
      setEditingId(null);
      form.reset();
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to update blogger', variant: 'destructive' });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest('DELETE', `/api/bloggers/${id}`);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: 'Success', description: 'Blogger deleted successfully' });
      queryClient.invalidateQueries({ queryKey: ['/api/bloggers'] });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to delete blogger', variant: 'destructive' });
    }
  });

  const handleEdit = (blogger: Blogger) => {
    form.reset({
      name: blogger.name,
      country: blogger.country,
      bio: blogger.bio,
      profileImage: blogger.profileImage,
    });
    setEditingId(blogger.id);
    setIsDialogOpen(true);
  };

  const onSubmit = (data: BloggerFormData) => {
    if (editingId) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Users className="w-8 h-8" />
          Power Bloggers Management
        </h1>
        <p className="text-muted-foreground mt-2">Manage country-specific cruise influencers and power bloggers</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Bloggers</CardTitle>
            <CardDescription>Add and manage power bloggers by country</CardDescription>
          </div>
          <Button onClick={() => { setEditingId(null); form.reset(); setIsDialogOpen(true); }} data-testid="button-add-blogger">
            <Plus className="w-4 h-4 mr-2" />
            Add Blogger
          </Button>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading...</div>
          ) : bloggers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No bloggers added yet</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Bio</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bloggers.map((blogger: Blogger) => (
                  <TableRow key={blogger.id} data-testid={`row-blogger-${blogger.id}`}>
                    <TableCell>{blogger.name}</TableCell>
                    <TableCell>{blogger.country}</TableCell>
                    <TableCell className="max-w-xs truncate">{blogger.bio || '-'}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${blogger.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {blogger.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </TableCell>
                    <TableCell className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(blogger)}
                        data-testid={`button-edit-blogger-${blogger.id}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteMutation.mutate(blogger.id)}
                        data-testid={`button-delete-blogger-${blogger.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Blogger' : 'Add New Blogger'}</DialogTitle>
            <DialogDescription>
              {editingId ? 'Update blogger information' : 'Add a new power blogger by country'}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Blogger name" {...field} data-testid="input-blogger-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Country</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Korea, USA, Japan" {...field} data-testid="input-blogger-country" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="bio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bio</FormLabel>
                    <FormControl>
                      <Input placeholder="Blogger bio" {...field} data-testid="input-blogger-bio" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="profileImage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Profile Image URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://..." {...field} data-testid="input-blogger-image" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2 justify-end pt-4">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)} data-testid="button-cancel">
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-blogger">
                  {editingId ? 'Update' : 'Add'} Blogger
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
